import { useState, useEffect, useCallback, useMemo } from 'react';
import { authFetch } from '@/utils/authFetch';

export function useAuditLogs() {
  // Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [filters, setFilters] = useState({
    actions: [],
    entityTypes: [],
    users: [],
  });
  const [ipAddress, setIpAddress] = useState('');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  // Data state
  const [auditLogs, setAuditLogs] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter option lists from server
  const [availableUsers, setAvailableUsers] = useState([]);
  const [availableEntityTypes, setAvailableEntityTypes] = useState([]);

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Reset to page 1 when any filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, dateRange, filters, ipAddress, itemsPerPage]);

  // Build query string helper
  const buildQueryParams = useCallback(
    (forExport = false) => {
      const params = new URLSearchParams();
      if (debouncedSearch) params.append('search', debouncedSearch);
      if (dateRange.start) params.append('startDate', dateRange.start);
      if (dateRange.end) params.append('endDate', dateRange.end);
      if (ipAddress) params.append('ipAddress', ipAddress);
      filters.actions.forEach((a) => params.append('actions', a));
      filters.entityTypes.forEach((e) => params.append('entityTypes', e));
      filters.users.forEach((u) => params.append('userNames', u));
      if (!forExport) {
        params.append('offset', String((currentPage - 1) * itemsPerPage));
        params.append('limit', String(itemsPerPage));
      }
      return params.toString();
    },
    [debouncedSearch, dateRange, filters, ipAddress, currentPage, itemsPerPage],
  );

  // Fetch audit logs
  const fetchAuditLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQueryParams();
      const response = await authFetch(`/api/audit?${qs}`);
      if (!response.ok) throw new Error('Failed to fetch');
      const result = await response.json();
      setAuditLogs(result.data);
      setTotalItems(result.total);
    } catch (err) {
      setError('Failed to load audit logs');
      console.error('Error loading audit logs:', err);
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams]);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  // Load filter options from server on mount
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const [usersRes, entityTypesRes] = await Promise.all([
          authFetch('/api/audit/users'),
          authFetch('/api/audit/entity-types'),
        ]);
        if (usersRes.ok) {
          setAvailableUsers(await usersRes.json());
        }
        if (entityTypesRes.ok) {
          setAvailableEntityTypes(await entityTypesRes.json());
        }
      } catch (err) {
        console.error('Error loading filter options:', err);
      }
    };
    loadFilterOptions();
  }, []);

  // Fetch all filtered data for export (no pagination)
  const fetchForExport = async () => {
    const qs = buildQueryParams(true);
    const response = await authFetch(`/api/audit/export?${qs}`);
    if (!response.ok) throw new Error('Export fetch failed');
    return response.json();
  };

  // Clear all filters
  const clearAllFilters = () => {
    setSearchTerm('');
    setDateRange({ start: '', end: '' });
    setFilters({ actions: [], entityTypes: [], users: [] });
    setIpAddress('');
  };

  // Active filter count
  const activeFilterCount = useMemo(() => {
    return (
      (debouncedSearch ? 1 : 0) +
      (dateRange.start || dateRange.end ? 1 : 0) +
      filters.actions.length +
      filters.entityTypes.length +
      filters.users.length +
      (ipAddress ? 1 : 0)
    );
  }, [debouncedSearch, dateRange, filters, ipAddress]);

  const totalPages = Math.ceil(totalItems / itemsPerPage);

  return {
    // Data
    auditLogs,
    totalItems,
    totalPages,
    loading,
    error,
    // Filters
    searchTerm,
    setSearchTerm,
    dateRange,
    setDateRange,
    filters,
    setFilters,
    ipAddress,
    setIpAddress,
    activeFilterCount,
    clearAllFilters,
    // Filter options
    availableUsers,
    availableEntityTypes,
    // Pagination
    currentPage,
    setCurrentPage,
    itemsPerPage,
    setItemsPerPage,
    // Actions
    refresh: fetchAuditLogs,
    fetchForExport,
  };
}
