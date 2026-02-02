import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '@/utils/api';

const AdminContext = createContext(undefined);

export const AdminProvider = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Shared data across all admin routes
  const [domains, setDomains] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [functionalRoles, setFunctionalRoles] = useState([]);
  const [operationalRoles, setOperationalRoles] = useState([]);
  const [users, setUsers] = useState([]);

  const loadAllData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [domainsData, permsData, funcRoles, opRoles, usersData] = await Promise.all([
        api.get('/domains'),
        api.get('/permissions'),
        api.get('/functional'),
        api.get('/operational'),
        api.get('/users'),
      ]);
      setDomains(domainsData);
      setPermissions(permsData);
      setFunctionalRoles(funcRoles);
      setOperationalRoles(opRoles);
      setUsers(usersData);
    } catch (err) {
      console.error('Failed to load admin data:', err);
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Load data on mount
  useEffect(() => {
    loadAllData();
  }, []);

  const reload = () => {
    loadAllData();
  };

  const value = {
    domains,
    permissions,
    functionalRoles,
    operationalRoles,
    users,
    loading,
    error,
    reload,
  };

  return (
    <AdminContext.Provider value={value}>
      {children}
    </AdminContext.Provider>
  );
};

export const useAdminContext = () => {
  const context = useContext(AdminContext);
  if (context === undefined) {
    throw new Error('useAdminContext must be used within an AdminProvider');
  }
  return context;
};
