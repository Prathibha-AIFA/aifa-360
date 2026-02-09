import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { useMsal, useIsAuthenticated } from '@azure/msal-react';
import { InteractionStatus } from '@azure/msal-browser';
import { loginRequest } from '../config/authConfig';

// Idle timeout (30 minutes)
const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000;

const AuthContext = createContext(undefined);

// Standalone MSAL reference for api.js
let msalInstanceRef = null;

export const setMsalInstance = (instance) => {
  msalInstanceRef = instance;
};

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

  // Access-control toggle
  const [accessControlEnabled, setAccessControlEnabled] = useState(() => {
    const stored = localStorage.getItem('access-control-enabled');
    return stored === null ? true : stored === 'true';
  });

  // Role simulation (SYSTEM_ADMIN testing)
  const [simulatedPermissions, setSimulatedPermissions] = useState(null);

  //  Guards to prevent request storms
  const isFetchingRef = useRef(false);
  const rateLimitHitRef = useRef(false);

  // Store MSAL instance globally
  useEffect(() => {
    setMsalInstance(instance);
  }, [instance]);

  /**
   * Fetch user profile (/api/auth/me)
   */
  const fetchUserProfile = useCallback(async () => {
    if (!isAuthenticated || accounts.length === 0) {
      setIsLoading(false);
      return;
    }

    if (isFetchingRef.current || rateLimitHitRef.current) {
      return;
    }

    isFetchingRef.current = true;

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

      //  HARD STOP on 429
      if (response.status === 429) {
        rateLimitHitRef.current = true;
        throw new Error('RATE_LIMIT');
      }

      if (!response.ok) {
        throw new Error(`Failed to fetch user profile: ${response.status}`);
      }

      const userData = await response.json();
      setCurrentUser(userData);
      setPermissions(userData.permissions || []);
    } catch (err) {
      console.error('Error fetching user profile:', err);

      if (err.message === 'RATE_LIMIT') {
        setError('Too many requests. Please try again later.');
      } else {
        setError(err.message);
      }
    } finally {
      isFetchingRef.current = false;
      setIsLoading(false);
    }
  }, [isAuthenticated, accounts, instance]);

  // Fetch profile once authentication is settled
  useEffect(() => {
    if (
      isAuthenticated &&
      inProgress === InteractionStatus.None &&
      !currentUser &&
      !rateLimitHitRef.current
    ) {
      fetchUserProfile();
    } else if (!isAuthenticated && inProgress === InteractionStatus.None) {
      setIsLoading(false);
    }
  }, [isAuthenticated, inProgress, currentUser, fetchUserProfile]);

  const login = useCallback(() => {
    instance.loginRedirect(loginRequest);
  }, [instance]);

  const logout = useCallback(async () => {
    try {
      if (accounts.length > 0) {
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
      }
    } catch (err) {
      console.warn('Failed to record logout event:', err);
    }

    await instance.logoutRedirect({
      account: accounts[0],
      onRedirectNavigate: () => false,
    });

    window.location.replace(`${window.location.origin}?logged_out`);
  }, [instance, accounts]);

  // ⏱ Idle timeout logout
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
    events.forEach(evt => window.addEventListener(evt, resetIdleTimer));
    resetIdleTimer();

    return () => {
      events.forEach(evt => window.removeEventListener(evt, resetIdleTimer));
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [isAuthenticated, logout]);

  // Permission helpers
  const hasPermission = useCallback(
    (permissionCode) => permissions.includes(permissionCode),
    [permissions]
  );

  const hasAnyPermission = useCallback(
    (permissionCodes) => permissionCodes.some(code => permissions.includes(code)),
    [permissions]
  );

  const toggleAccessControl = useCallback((enabled) => {
    setAccessControlEnabled(enabled);
    localStorage.setItem('access-control-enabled', String(enabled));
  }, []);

  const effectivePermissions = useMemo(() => {
    if (!accessControlEnabled) return null;
    if (simulatedPermissions) return simulatedPermissions;
    return permissions;
  }, [accessControlEnabled, simulatedPermissions, permissions]);

  const canAccess = useCallback(
    (requiredPermissions) => {
      if (!requiredPermissions || requiredPermissions.length === 0) return true;
      if (effectivePermissions === null) return true;
      return requiredPermissions.some(code =>
        effectivePermissions.includes(code)
      );
    },
    [effectivePermissions]
  );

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
    refreshUser: () => {
      rateLimitHitRef.current = false;
      fetchUserProfile();
    },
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
