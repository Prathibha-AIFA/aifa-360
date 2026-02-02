import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(undefined);

export const ThemeProvider = ({ children }) => {
  // Three modes: 'light', 'dark', 'system'
  const [themeMode, setThemeMode] = useState(() => {
    // Initialize from localStorage, default to 'system'
    return localStorage.getItem('theme-mode') || 'system';
  });

  // Actual applied theme: 'light' or 'dark'
  const [appliedTheme, setAppliedTheme] = useState('light');

  // Detect system preference
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleSystemThemeChange = (e) => {
      if (themeMode === 'system') {
        const systemTheme = e.matches ? 'dark' : 'light';
        setAppliedTheme(systemTheme);
        updateDocumentTheme(systemTheme);
      }
    };

    // Initial system theme detection
    if (themeMode === 'system') {
      const systemTheme = mediaQuery.matches ? 'dark' : 'light';
      setAppliedTheme(systemTheme);
      updateDocumentTheme(systemTheme);
    }

    // Listen for system theme changes
    mediaQuery.addEventListener('change', handleSystemThemeChange);
    return () => mediaQuery.removeEventListener('change', handleSystemThemeChange);
  }, [themeMode]);

  // Apply theme when mode changes
  useEffect(() => {
    if (themeMode === 'light' || themeMode === 'dark') {
      setAppliedTheme(themeMode);
      updateDocumentTheme(themeMode);
    }
    // Persist to localStorage
    localStorage.setItem('theme-mode', themeMode);
  }, [themeMode]);

  const updateDocumentTheme = (theme) => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  };

  const setTheme = (mode) => {
    setThemeMode(mode);
  };

  const value = {
    themeMode,      // 'light', 'dark', or 'system'
    appliedTheme,   // actual theme applied: 'light' or 'dark'
    setTheme,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
