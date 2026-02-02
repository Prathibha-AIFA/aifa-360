import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Users, TrendingUp, Search, Filter, Clock } from 'lucide-react';
import { resourceAllocationApi } from '@/utils/resourceAllocationApi';
import { authFetch } from '@/utils/authFetch';
import ErrorDisplay from '@/components/common/Loading/ErrorDisplay';
import AllocationFormModal from './AllocationFormModal';
import AllocationDetailsModal from './AllocationDetailsModal';
import NewAllocationModal from './NewAllocationModal';
import Pagination from '@/components/common/Pagination/Pagination';
import EntityAuditTrail from '@/components/EntityAuditTrail';
import TableActionButtons from '@/components/common/Table/TableActionButtons';

const ResourceAllocationManagement = ({ defaultTab = 'all' }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState(defaultTab); // 'all', 'bench', 'statistics'

  // Data state
  const [allocations, setAllocations] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [benchEmployees, setBenchEmployees] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);

  // UI state
  const [showFormModal, setShowFormModal] = useState(false);
  const [showNewAllocationModal, setShowNewAllocationModal] = useState(false);
  const [newAllocationPreselectedEmployee, setNewAllocationPreselectedEmployee] = useState(null);
  const [editingAllocation, setEditingAllocation] = useState(null);
  const [selectedAllocation, setSelectedAllocation] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'active', 'upcoming', 'completed'
  const [loadingFormData, setLoadingFormData] = useState(false);

  // Pagination state for allocations tab
  const [allocationsCurrentPage, setAllocationsCurrentPage] = useState(1);
  const [allocationsItemsPerPage, setAllocationsItemsPerPage] = useState(10);

  // Pagination state for bench tab
  const [benchCurrentPage, setBenchCurrentPage] = useState(1);
  const [benchItemsPerPage, setBenchItemsPerPage] = useState(12); // Grid layout, so 12 items works well

  useEffect(() => {
    loadAllData();
  }, []);

  // Reset to first page when filters or search changes
  useEffect(() => {
    setAllocationsCurrentPage(1);
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    setBenchCurrentPage(1);
  }, [benchEmployees.length]);

  const loadAllData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Only load essential data needed for initial render
      const [allocationsData, statsData, benchData] = await Promise.all([
        resourceAllocationApi.getAll(),
        resourceAllocationApi.getStatistics(),
        resourceAllocationApi.getFullBenchEmployees(),
      ]);

      setAllocations(allocationsData);
      setStatistics(statsData);
      setBenchEmployees(benchData);
      // Don't load employees and projects yet - load them when form modal opens
    } catch (err) {
      setError(err.message || 'Failed to load allocation data');
    } finally {
      setLoading(false);
    }
  };

  // Lazy load employees and projects only when needed
  const loadEmployeesAndProjects = async () => {
    if (employees.length === 0 || projects.length === 0) {
      setLoadingFormData(true);
      try {
        const [employeesData, projectsData] = await Promise.all([
          employees.length === 0 ? authFetch('/api/employees').then(r => r.json()) : Promise.resolve(employees),
          projects.length === 0 ? authFetch('/api/roles/projects').then(r => r.ok ? r.json() : []) : Promise.resolve(projects),
        ]);
        setEmployees(employeesData);
        setProjects(projectsData);
      } catch (err) {
        console.error('Failed to load employees/projects:', err);
      } finally {
        setLoadingFormData(false);
      }
    }
  };

  const handleAddAllocation = () => {
    setNewAllocationPreselectedEmployee(null);
    setShowNewAllocationModal(true);
  };

  const handleEditAllocation = async (allocation) => {
    await loadEmployeesAndProjects(); // Load data only when needed
    setEditingAllocation(allocation);
    setShowFormModal(true);
  };

  const handleDeleteAllocation = async (id) => {
    if (!confirm('Are you sure you want to delete this allocation?')) return;
    try {
      await resourceAllocationApi.delete(id);
      await loadAllData();
    } catch (err) {
      alert('Failed to delete allocation: ' + err.message);
    }
  };

  const handleSaveAllocation = async (allocationData) => {
    try {
      if (editingAllocation?.id) {
        await resourceAllocationApi.update(editingAllocation.id, allocationData);
      } else {
        await resourceAllocationApi.create(allocationData);
      }
      setShowFormModal(false);
      await loadAllData();
    } catch (err) {
      throw err; // Let the modal handle the error
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatBenchAge = (days) => {
    if (days == null) return null;
    if (days === 0) return 'Today';
    if (days < 30) return `${days}d`;
    const months = Math.floor(days / 30);
    const remainingDays = days % 30;
    if (months < 12) {
      return remainingDays > 0 ? `${months}m ${remainingDays}d` : `${months}m`;
    }
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    return remainingMonths > 0 ? `${years}y ${remainingMonths}m` : `${years}y`;
  };

  const getBenchAgeColor = (days) => {
    if (days <= 15) return { text: 'text-green-700 dark:text-green-300', bg: 'bg-green-50 dark:bg-green-900/20', border: 'border-green-200 dark:border-green-800', icon: 'text-green-600 dark:text-green-400' };
    if (days <= 30) return { text: 'text-yellow-700 dark:text-yellow-300', bg: 'bg-yellow-50 dark:bg-yellow-900/20', border: 'border-yellow-200 dark:border-yellow-800', icon: 'text-yellow-600 dark:text-yellow-400' };
    if (days <= 60) return { text: 'text-orange-700 dark:text-orange-300', bg: 'bg-orange-50 dark:bg-orange-900/20', border: 'border-orange-200 dark:border-orange-800', icon: 'text-orange-600 dark:text-orange-400' };
    return { text: 'text-red-700 dark:text-red-300', bg: 'bg-red-50 dark:bg-red-900/20', border: 'border-red-200 dark:border-red-800', icon: 'text-red-600 dark:text-red-400' };
  };

  const getAllocationStatus = (allocation) => {
    const today = new Date();
    const startDate = new Date(allocation.allocationStartDate);
    const endDate = new Date(allocation.allocationEndDate);

    if (endDate < today) {
      return { label: 'Completed', className: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400' };
    } else if (startDate > today) {
      return { label: 'Upcoming', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' };
    } else {
      return { label: 'Active', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' };
    }
  };

  const filteredAllocations = useMemo(() => {
    return allocations.filter(allocation => {
      const matchesSearch =
        allocation.employee?.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        allocation.employee?.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        allocation.employee?.employeeId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        allocation.project?.projectName?.toLowerCase().includes(searchTerm.toLowerCase());

      if (statusFilter === 'all') return matchesSearch;

      const status = getAllocationStatus(allocation);
      return matchesSearch && status.label.toLowerCase() === statusFilter;
    });
  }, [allocations, searchTerm, statusFilter]);

  // Pagination calculations for allocations tab
  const allocationsTotalPages = Math.ceil(filteredAllocations.length / allocationsItemsPerPage);
  const paginatedAllocations = useMemo(() => {
    const startIndex = (allocationsCurrentPage - 1) * allocationsItemsPerPage;
    const endIndex = startIndex + allocationsItemsPerPage;
    return filteredAllocations.slice(startIndex, endIndex);
  }, [filteredAllocations, allocationsCurrentPage, allocationsItemsPerPage]);

  // Pagination calculations for bench tab
  const benchTotalPages = Math.ceil(benchEmployees.length / benchItemsPerPage);
  const paginatedBenchEmployees = useMemo(() => {
    const startIndex = (benchCurrentPage - 1) * benchItemsPerPage;
    const endIndex = startIndex + benchItemsPerPage;
    return benchEmployees.slice(startIndex, endIndex);
  }, [benchEmployees, benchCurrentPage, benchItemsPerPage]);

  // Pagination handlers for allocations tab
  const handleAllocationsPageChange = (page) => {
    setAllocationsCurrentPage(page);
  };

  const handleAllocationsItemsPerPageChange = (newItemsPerPage) => {
    setAllocationsItemsPerPage(newItemsPerPage);
    setAllocationsCurrentPage(1);
  };

  // Pagination handlers for bench tab
  const handleBenchPageChange = (page) => {
    setBenchCurrentPage(page);
  };

  const handleBenchItemsPerPageChange = (newItemsPerPage) => {
    setBenchItemsPerPage(newItemsPerPage);
    setBenchCurrentPage(1);
  };

  if (error) {
    return <ErrorDisplay error={error} onRetry={loadAllData} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Resource Allocation Management</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage employee project allocations and track utilization</p>
        </div>
        <button
          onClick={handleAddAllocation}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          New Allocation
        </button>
      </div>

      {/* Statistics Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 animate-pulse">
              <div className="flex items-center justify-between mb-2">
                <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
                <div className="h-5 w-5 bg-gray-200 dark:bg-gray-700 rounded" />
              </div>
              <div className="h-8 w-16 bg-gray-200 dark:bg-gray-700 rounded mt-2" />
              <div className="h-3 w-20 bg-gray-200 dark:bg-gray-700 rounded mt-2" />
            </div>
          ))}
        </div>
      ) : statistics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm text-gray-500 dark:text-gray-400">Total Employees</div>
              <Users className="w-5 h-5 text-gray-400" />
            </div>
            <div className="text-3xl font-bold text-gray-900 dark:text-gray-100">{statistics.totalEmployees}</div>
          </div>

          <div className="bg-gradient-to-br from-yellow-50 to-amber-50 rounded-xl border border-yellow-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm text-yellow-700">On Bench</div>
              <Users className="w-5 h-5 text-yellow-600" />
            </div>
            <div className="text-3xl font-bold text-yellow-700">{statistics.fullBench}</div>
            <div className="text-xs text-yellow-600 mt-1">
              {((statistics.fullBench / statistics.totalEmployees) * 100).toFixed(1)}% of total
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm text-blue-700">Partially Allocated</div>
              <TrendingUp className="w-5 h-5 text-blue-600" />
            </div>
            <div className="text-3xl font-bold text-blue-700">{statistics.partiallyAllocated}</div>
            <div className="text-xs text-blue-600 mt-1">
              {((statistics.partiallyAllocated / statistics.totalEmployees) * 100).toFixed(1)}% of total
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border border-green-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm text-green-700">Fully Allocated</div>
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <div className="text-3xl font-bold text-green-700">{statistics.fullyAllocated}</div>
            <div className="text-xs text-green-600 mt-1">
              {((statistics.fullyAllocated / statistics.totalEmployees) * 100).toFixed(1)}% of total
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700">
        <div className="border-b dark:border-gray-700">
          <nav className="flex gap-4 px-6">
            <button
              onClick={() => setActiveTab('all')}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'all'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              All Allocations {!loading && `(${allocations.length})`}
            </button>
            <button
              onClick={() => setActiveTab('bench')}
              className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'bench'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              Bench Resources {!loading && `(${benchEmployees.length})`}
            </button>
          </nav>
        </div>

        {/* All Allocations Tab */}
        {activeTab === 'all' && (
          <div className="p-6">
            {/* Search and Filter */}
            <div className="mb-6 flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by employee name, ID, or project..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-gray-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              {(searchTerm || statusFilter !== 'all') && (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                  }}
                  className="px-3 py-2 text-sm text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Allocations Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-gray-50 dark:bg-gray-900 dark:border-gray-700">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Employee</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Project</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Role</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Period</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Allocation</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    [...Array(allocationsItemsPerPage)].map((_, i) => (
                      <tr key={i} className="animate-pulse border-b last:border-b-0 dark:border-gray-700">
                        <td className="px-4 py-3">
                          <div className="h-4 w-28 bg-gray-200 dark:bg-gray-700 rounded mb-1" />
                          <div className="h-3 w-16 bg-gray-200 dark:bg-gray-700 rounded" />
                        </td>
                        <td className="px-4 py-3">
                          <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded mb-1" />
                          <div className="h-3 w-20 bg-gray-200 dark:bg-gray-700 rounded" />
                        </td>
                        <td className="px-4 py-3"><div className="h-4 w-20 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                        <td className="px-4 py-3">
                          <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded mb-1" />
                          <div className="h-3 w-20 bg-gray-200 dark:bg-gray-700 rounded" />
                        </td>
                        <td className="px-4 py-3"><div className="h-2 w-16 bg-gray-200 dark:bg-gray-700 rounded-full" /></td>
                        <td className="px-4 py-3"><div className="h-6 w-16 bg-gray-200 dark:bg-gray-700 rounded-full" /></td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded" />
                            <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded" />
                            <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded" />
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : paginatedAllocations.length > 0 ? (
                    paginatedAllocations.map((allocation) => {
                      const status = getAllocationStatus(allocation);
                      return (
                        <tr key={allocation.id} className="border-b last:border-b-0 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700/50">
                          <td className="px-4 py-3">
                            <div className="font-medium text-gray-900 dark:text-gray-100">
                              {allocation.employee?.firstName} {allocation.employee?.lastName}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">{allocation.employee?.employeeId}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-gray-900 dark:text-gray-100">{allocation.project?.projectName}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">{allocation.project?.clientName}</div>
                          </td>
                          <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{allocation.role || '-'}</td>
                          <td className="px-4 py-3">
                            <div className="text-sm text-gray-900 dark:text-gray-100">{formatDate(allocation.allocationStartDate)}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">to {formatDate(allocation.allocationEndDate)}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-16 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                                <div
                                  className="bg-indigo-600 h-2 rounded-full"
                                  style={{ width: `${allocation.allocationPercentage}%` }}
                                />
                              </div>
                              <span className="text-sm font-medium text-indigo-600">
                                {allocation.allocationPercentage}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${status.className}`}>
                              {status.label}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <TableActionButtons
                              onView={() => setSelectedAllocation(allocation)}
                              onEdit={() => handleEditAllocation(allocation)}
                              onDelete={() => handleDeleteAllocation(allocation.id)}
                            />
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="7" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                        No allocations found matching your criteria
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {!loading && filteredAllocations.length > 0 && (
                <Pagination
                  currentPage={allocationsCurrentPage}
                  totalPages={allocationsTotalPages}
                  totalItems={filteredAllocations.length}
                  itemsPerPage={allocationsItemsPerPage}
                  onPageChange={handleAllocationsPageChange}
                  onItemsPerPageChange={handleAllocationsItemsPerPageChange}
                />
              )}
            </div>
          </div>
        )}

        {/* Bench Resources Tab */}
        {activeTab === 'bench' && (
          <div className="p-6">
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Available Resources</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Employees currently not allocated to any projects</p>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="border dark:border-gray-700 rounded-lg p-4 animate-pulse dark:bg-gray-800">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded mb-1" />
                        <div className="h-3 w-16 bg-gray-200 dark:bg-gray-700 rounded" />
                      </div>
                      <div className="h-5 w-16 bg-gray-200 dark:bg-gray-700 rounded-full" />
                    </div>
                    <div className="space-y-2">
                      <div className="h-4 w-full bg-gray-200 dark:bg-gray-700 rounded" />
                      <div className="h-4 w-3/4 bg-gray-200 dark:bg-gray-700 rounded" />
                      <div className="h-4 w-1/2 bg-gray-200 dark:bg-gray-700 rounded" />
                    </div>
                    <div className="h-9 w-full bg-gray-200 dark:bg-gray-700 rounded-lg mt-4" />
                  </div>
                ))}
              </div>
            ) : paginatedBenchEmployees.length > 0 ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {paginatedBenchEmployees.map((employee) => (
                    <div key={employee.id} className="border dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow dark:bg-gray-800">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="font-semibold text-gray-900 dark:text-gray-100">
                            {employee.firstName} {employee.lastName}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">{employee.employeeId}</div>
                        </div>
                        <span className="px-2 py-1 bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300 rounded-full text-xs font-medium">
                          On Bench
                        </span>
                      </div>

                      {employee.benchAgeDays != null && (() => {
                        const colors = getBenchAgeColor(employee.benchAgeDays);
                        return (
                          <div className={`mb-3 flex items-center gap-1.5 px-2.5 py-1.5 ${colors.bg} border ${colors.border} rounded-lg`}>
                            <Clock className={`w-3.5 h-3.5 ${colors.icon}`} />
                            <span className={`text-xs font-medium ${colors.text}`}>
                              Bench Age: {formatBenchAge(employee.benchAgeDays)}
                            </span>
                          </div>
                        );
                      })()}

                      <div className="space-y-2 text-sm">
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Role:</span>{' '}
                          <span className="text-gray-900 dark:text-gray-100">{employee.role || '-'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Department:</span>{' '}
                          <span className="text-gray-900 dark:text-gray-100">{employee.department || '-'}</span>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Experience:</span>{' '}
                          <span className="text-gray-900 dark:text-gray-100">
                            {employee.experienceYears}y {employee.experienceMonths}m
                          </span>
                        </div>
                        {employee.primaryTechnology && (
                          <div>
                            <span className="text-gray-500 dark:text-gray-400">Primary Tech:</span>{' '}
                            <span className="text-gray-900 dark:text-gray-100">{employee.primaryTechnology}</span>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => {
                          setNewAllocationPreselectedEmployee(employee.id);
                          setShowNewAllocationModal(true);
                        }}
                        className="mt-4 w-full px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
                      >
                        Allocate to Project
                      </button>
                    </div>
                  ))}
                </div>

                {benchEmployees.length > 0 && (
                  <div className="mt-6 border-t dark:border-gray-700">
                    <Pagination
                      currentPage={benchCurrentPage}
                      totalPages={benchTotalPages}
                      totalItems={benchEmployees.length}
                      itemsPerPage={benchItemsPerPage}
                      onPageChange={handleBenchPageChange}
                      onItemsPerPageChange={handleBenchItemsPerPageChange}
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No Bench Resources</h3>
                <p className="text-gray-500 dark:text-gray-400">All employees are currently allocated to projects</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* New Allocation Modal */}
      {showNewAllocationModal && (
        <NewAllocationModal
          onClose={() => setShowNewAllocationModal(false)}
          onSave={async () => {
            setShowNewAllocationModal(false);
            await loadAllData();
          }}
          preselectedEmployeeId={newAllocationPreselectedEmployee}
        />
      )}

      {/* Allocation Form Modal (for editing) */}
      {showFormModal && (
        <AllocationFormModal
          allocation={editingAllocation}
          employees={employees}
          projects={projects}
          onClose={() => setShowFormModal(false)}
          onSave={handleSaveAllocation}
          loading={loadingFormData}
        />
      )}

      {/* Allocation Details Modal */}
      {selectedAllocation && (
        <AllocationDetailsModal
          allocation={selectedAllocation}
          onClose={() => setSelectedAllocation(null)}
          onEdit={handleEditAllocation}
          onDelete={handleDeleteAllocation}
        />
      )}

      <EntityAuditTrail entityType="ResourceAllocation" title="Allocation Changes Log" />
    </div>
  );
};

export default ResourceAllocationManagement;
