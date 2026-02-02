/**
 * Resource Allocation API Service
 * Handles all API calls related to resource allocations
 */

import { authFetch } from '@/utils/authFetch';

const BASE_URL = '/api/resource-allocations';

export const resourceAllocationApi = {
  // Get all resource allocations
  getAll: async () => {
    const res = await authFetch(BASE_URL);
    if (!res.ok) throw new Error('Failed to fetch allocations');
    return res.json();
  },

  // Get allocation by ID
  getById: async (id) => {
    const res = await authFetch(`${BASE_URL}/${id}`);
    if (!res.ok) throw new Error('Failed to fetch allocation');
    return res.json();
  },

  // Get allocations for a specific employee
  getByEmployeeId: async (employeeId) => {
    const res = await authFetch(`${BASE_URL}/employee/${employeeId}`);
    if (!res.ok) throw new Error('Failed to fetch employee allocations');
    return res.json();
  },

  // Get allocations for a specific project
  getByProjectId: async (projectId) => {
    const res = await authFetch(`${BASE_URL}/project/${projectId}`);
    if (!res.ok) throw new Error('Failed to fetch project allocations');
    return res.json();
  },

  // Get employee allocation summary (current allocations, capacity, etc.)
  getEmployeeAllocationSummary: async (employeeId) => {
    const res = await authFetch(`${BASE_URL}/employee/${employeeId}/summary`);
    if (!res.ok) throw new Error('Failed to fetch employee allocation summary');
    return res.json();
  },

  // Get all employees with available capacity (< 100% allocation)
  getAvailableEmployees: async () => {
    const res = await authFetch(`${BASE_URL}/available`);
    if (!res.ok) throw new Error('Failed to fetch available employees');
    return res.json();
  },

  // Get all employees currently on bench (0% allocation)
  getFullBenchEmployees: async () => {
    const res = await authFetch(`${BASE_URL}/bench`);
    if (!res.ok) throw new Error('Failed to fetch bench employees');
    return res.json();
  },

  // Search for available bench resources based on criteria
  findBenchResources: async (criteria) => {
    const queryParams = new URLSearchParams();
    if (criteria.role) queryParams.append('role', criteria.role);
    if (criteria.skills) queryParams.append('skills', criteria.skills.join(','));
    if (criteria.startDate) queryParams.append('startDate', criteria.startDate);
    if (criteria.endDate) queryParams.append('endDate', criteria.endDate);
    if (criteria.allocationPercentage) queryParams.append('allocationPercentage', criteria.allocationPercentage);
    if (criteria.primaryTechnology) queryParams.append('primaryTechnology', criteria.primaryTechnology);

    const res = await authFetch(`${BASE_URL}/bench/search?${queryParams.toString()}`);
    if (!res.ok) throw new Error('Failed to search bench resources');
    return res.json();
  },

  // Get count of available bench resources
  getBenchResourceCount: async (criteria) => {
    const queryParams = new URLSearchParams();
    if (criteria.role) queryParams.append('role', criteria.role);
    if (criteria.skills) queryParams.append('skills', criteria.skills.join(','));
    if (criteria.startDate) queryParams.append('startDate', criteria.startDate);
    if (criteria.endDate) queryParams.append('endDate', criteria.endDate);
    if (criteria.allocationPercentage) queryParams.append('allocationPercentage', criteria.allocationPercentage);
    if (criteria.primaryTechnology) queryParams.append('primaryTechnology', criteria.primaryTechnology);

    const res = await authFetch(`${BASE_URL}/bench/count?${queryParams.toString()}`);
    if (!res.ok) throw new Error('Failed to get bench resource count');
    return res.json();
  },

  // Get allocation statistics (total employees, bench, partially allocated, fully allocated)
  getStatistics: async () => {
    const res = await authFetch(`${BASE_URL}/statistics`);
    if (!res.ok) throw new Error('Failed to fetch allocation statistics');
    return res.json();
  },

  // Get allocation statistics trend over time
  getStatisticsTrend: async (months = 6) => {
    const res = await authFetch(`${BASE_URL}/statistics/trend?months=${months}`);
    if (!res.ok) throw new Error('Failed to fetch allocation trend');
    return res.json();
  },

  // Create multiple resource allocations at once
  createBulk: async (allocationsData) => {
    const res = await authFetch(`${BASE_URL}/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(allocationsData),
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ message: 'Failed to create allocations' }));
      throw new Error(errorData.message || 'Failed to create allocations');
    }
    return res.json();
  },

  // Create a new resource allocation
  create: async (allocationData) => {
    const res = await authFetch(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(allocationData),
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ message: 'Failed to create allocation' }));
      throw new Error(errorData.message || 'Failed to create allocation');
    }
    return res.json();
  },

  // Update an existing resource allocation
  update: async (id, allocationData) => {
    const res = await authFetch(`${BASE_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(allocationData),
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ message: 'Failed to update allocation' }));
      throw new Error(errorData.message || 'Failed to update allocation');
    }
    return res.json();
  },

  // Deactivate an allocation (soft delete)
  deactivate: async (id) => {
    const res = await authFetch(`${BASE_URL}/${id}/deactivate`, {
      method: 'PUT',
    });
    if (!res.ok) throw new Error('Failed to deactivate allocation');
    return res.json();
  },

  // Delete an allocation (hard delete)
  delete: async (id) => {
    const res = await authFetch(`${BASE_URL}/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete allocation');
    return res.json();
  },

  // Check if an allocation would cause over-allocation
  checkOverlap: async (checkData) => {
    const res = await authFetch(`${BASE_URL}/check-overlap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(checkData),
    });
    if (!res.ok) throw new Error('Failed to check allocation overlap');
    return res.json();
  },
};
