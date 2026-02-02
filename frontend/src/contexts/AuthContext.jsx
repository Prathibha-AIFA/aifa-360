import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useMsal, useIsAuthenticated } from '@azure/msal-react';
import { InteractionStatus } from '@azure/msal-browser';
import { loginRequest } from '../config/authConfig';

// Idle timeout in milliseconds (default: 30 minutes)
const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000;

const AuthContext = createContext(undefined);

// Standalone token acquisition — used by api.js without needing React context
let msalInstanceRef = null;

export const setMsalInstance = (instance) => {
  msalInstanceRef = instance;
};

/**
 * Acquires an access token silently using the MSAL instance.
 * Called by the API utility to attach Bearer tokens to requests.
 */
export const getAccessToken = async () => {
  if (!msalInstanceRef) return null;

  const accounts = msalInstanceRef.getAllAccounts();
  if (accounts.length === 0) return null;

  try {
    const response = await msalInstanceRef.acquireTokenSilent({
      ...loginRequest,
      account: accounts[0],
    });
    return response.accessToken;
  } catch (error) {
    // Silent token acquisition failed — force interactive login
    console.error('Silent token acquisition failed:', error);
    try {
      await msalInstanceRef.acquireTokenRedirect(loginRequest);
    } catch (redirectError) {
      console.error('Token redirect failed:', redirectError);
    }
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const { instance, accounts, inProgress } = useMsal();
  const isAuthenticated = useIsAuthenticated();

  const [currentUser, setCurrentUser] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Access control enforcement toggle — persisted in localStorage
  const [accessControlEnabled, setAccessControlEnabled] = useState(() => {
    const stored = localStorage.getItem('access-control-enabled');
    return stored === null ? true : stored === 'true';
  });

  // Role simulator state (for SYSTEM_ADMIN testing)
  const [simulatedPermissions, setSimulatedPermissions] = useState(null);

  // Store MSAL instance for the standalone getAccessToken function
  useEffect(() => {
    setMsalInstance(instance);
  }, [instance]);

  /**
   * Fetches the user profile from the backend /api/auth/me endpoint.
   * The backend validates the Azure AD token and returns the user
   * with their functional role, operational roles, and resolved permissions.
   */
  const fetchUserProfile = useCallback(async () => {
    if (!isAuthenticated || accounts.length === 0) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const tokenResponse = await instance.acquireTokenSilent({
        ...loginRequest,
        account: accounts[0],
      });

      const response = await fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${tokenResponse.accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch user profile: ${response.status}`);
      }

      const userData = await response.json();
      setCurrentUser(userData);
      setPermissions(userData.permissions || []);
    } catch (err) {
      console.error('Error fetching user profile:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, accounts, instance]);

  // Fetch user profile once authenticated
  useEffect(() => {
    if (isAuthenticated && inProgress === InteractionStatus.None) {
      fetchUserProfile();
    } else if (!isAuthenticated && inProgress === InteractionStatus.None) {
      setIsLoading(false);
    }
  }, [isAuthenticated, inProgress, fetchUserProfile]);

  const login = useCallback(() => {
    instance.loginRedirect(loginRequest);
  }, [instance]);

  const logout = useCallback(async () => {
    // Record logout event in audit logs before MSAL redirect
    try {
      const tokenResponse = await instance.acquireTokenSilent({
        ...loginRequest,
        account: accounts[0],
      });
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenResponse.accessToken}`,
          'Content-Type': 'application/json',
        },
      });
    } catch (err) {
      // Best-effort — proceed with logout even if audit call fails
      console.warn('Failed to record logout event:', err);
    }

    // Clear MSAL cache locally without navigating to Microsoft's logout page
    await instance.logoutRedirect({
      account: accounts[0],
      onRedirectNavigate: () => false,
    });
    // Reload to show login page with logged-out indicator
    window.location.replace(`${window.location.origin}?logged_out`);
  }, [instance, accounts]);

  // Idle session timeout — logs out user after inactivity
  const idleTimerRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) return;

    const resetIdleTimer = () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        console.warn('Session idle timeout — logging out.');
        logout();
      }, SESSION_IDLE_TIMEOUT_MS);
    };

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((evt) => window.addEventListener(evt, resetIdleTimer));
    resetIdleTimer(); // start the timer immediately

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [isAuthenticated, logout]);

  /**
   * Check if the current user has a specific permission.
   */
  const hasPermission = useCallback(
    (permissionCode) => permissions.includes(permissionCode),
    [permissions],
  );

  /**
   * Check if the current user has any of the given permissions.
   */
  const hasAnyPermission = useCallback(
    (permissionCodes) => permissionCodes.some((code) => permissions.includes(code)),
    [permissions],
  );

  const toggleAccessControl = useCallback((enabled) => {
    setAccessControlEnabled(enabled);
    localStorage.setItem('access-control-enabled', String(enabled));
  }, []);

  // Effective permissions: simulated (if active) > real permissions
  // null when enforcement is off (means everything is accessible)
  const effectivePermissions = useMemo(() => {
    if (!accessControlEnabled) return null;
    if (simulatedPermissions) return simulatedPermissions;
    return permissions;
  }, [accessControlEnabled, simulatedPermissions, permissions]);

  /**
   * Check if user can access a screen based on required permissions.
   * Used by sidebar filtering and route guards.
   */
  const canAccess = useCallback((requiredPermissions) => {
    if (!requiredPermissions || requiredPermissions.length === 0) return true;
    if (effectivePermissions === null) return true;
    return requiredPermissions.some(code => effectivePermissions.includes(code));
  }, [effectivePermissions]);

  const value = {
    currentUser,
    permissions,
    isAuthenticated,
    isLoading: isLoading || inProgress !== InteractionStatus.None,
    error,
    login,
    logout,
    hasPermission,
    hasAnyPermission,
    refreshUser: fetchUserProfile,
    accessControlEnabled,
    toggleAccessControl,
    canAccess,
    simulatedPermissions,
    setSimulatedPermissions,
    isSimulating: simulatedPermissions !== null,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
