import React, { useState, useMemo, useEffect } from 'react';
import { Plus, Search, ChevronUp, ChevronDown, TrendingUp, Download, Upload, Columns, Filter, X, Clock } from 'lucide-react';
import TableActionButtons from '@/components/common/Table/TableActionButtons';
import MultiSelectFilter from '@/components/common/Filter/MultiSelectFilter';
import Pagination from '@/components/common/Pagination/Pagination';
import { resourceAllocationApi } from '@/utils/resourceAllocationApi';

const EmployeesGrid = ({
  employees,
  loading = false,
  onAdd,
  onEdit,
  onDelete,
  onView,
  onImport,
  showAllocationInfo = true, // Show allocation info by default for managers
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    departments: [],
    roles: [],
    statuses: [],
  });
  const [sortConfig, setSortConfig] = useState({
    key: null,
    direction: 'asc',
  });
  const [allocationSummaries, setAllocationSummaries] = useState({});
  const [loadingAllocations, setLoadingAllocations] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    employeeId: true,
    name: true,
    role: true,
    department: true,
    status: true,
    experience: true,
    allocation: showAllocationInfo,
    allocationStatus: showAllocationInfo,
  });
  const [showColumnsMenu, setShowColumnsMenu] = useState(false);
  const [showFiltersMenu, setShowFiltersMenu] = useState(false);

  // Reset to first page when filters or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filters]);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showColumnsMenu || showFiltersMenu) {
        const target = event.target;
        const isColumnsButton = target.closest('button')?.textContent?.includes('COLUMNS');
        const isFiltersButton = target.closest('button')?.textContent?.includes('FILTERS');
        const isInsideMenu = target.closest('.absolute');

        if (!isColumnsButton && !isFiltersButton && !isInsideMenu) {
          setShowColumnsMenu(false);
          setShowFiltersMenu(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showColumnsMenu, showFiltersMenu]);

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
    if (days <= 15) return { text: 'text-green-600 dark:text-green-400', bg: 'bg-green-50 dark:bg-green-900/20', border: 'border-green-200 dark:border-green-800', icon: 'text-green-500 dark:text-green-400' };
    if (days <= 30) return { text: 'text-yellow-700 dark:text-yellow-300', bg: 'bg-yellow-50 dark:bg-yellow-900/20', border: 'border-yellow-200 dark:border-yellow-800', icon: 'text-yellow-500 dark:text-yellow-400' };
    if (days <= 60) return { text: 'text-orange-700 dark:text-orange-300', bg: 'bg-orange-50 dark:bg-orange-900/20', border: 'border-orange-200 dark:border-orange-800', icon: 'text-orange-500 dark:text-orange-400' };
    return { text: 'text-red-700 dark:text-red-300', bg: 'bg-red-50 dark:bg-red-900/20', border: 'border-red-200 dark:border-red-800', icon: 'text-red-500 dark:text-red-400' };
  };

  const getAllocationBadge = (employeeId) => {
    const summary = allocationSummaries[employeeId];
    if (!summary) return <span className="text-xs text-gray-400">-</span>;

    const { isBench, isFullyAllocated, benchAgeDays } = summary;

    if (isBench) {
      const colors = benchAgeDays != null ? getBenchAgeColor(benchAgeDays) : null;
      return (
        <div className="flex items-center gap-1.5">
          <span className="px-2 py-1 bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300 rounded-full text-xs font-medium">On Bench</span>
          {benchAgeDays != null && colors && (
            <span className={`flex items-center gap-0.5 text-xs font-medium ${colors.text}`} title={`On bench for ${formatBenchAge(benchAgeDays)}`}>
              <Clock className={`w-3 h-3 ${colors.icon}`} />
              {formatBenchAge(benchAgeDays)}
            </span>
          )}
        </div>
      );
    } else if (isFullyAllocated) {
      return <span className="px-2 py-1 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 rounded-full text-xs font-medium">Fully Allocated</span>;
    } else {
      return <span className="px-2 py-1 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 rounded-full text-xs font-medium">Partially Allocated</span>;
    }
  };

  const getAllocationPercentage = (employeeId) => {
    const summary = allocationSummaries[employeeId];
    if (!summary) return '-';
    return `${summary.currentAllocationPercentage}%`;
  };

  // Get unique departments and roles for filter dropdowns
  const departments = useMemo(() => {
    return [...new Set(employees.map(emp => emp.department).filter(Boolean))];
  }, [employees]);

  const roles = useMemo(() => {
    return [...new Set(employees.map(emp => emp.role).filter(Boolean))];
  }, [employees]);

  // Filter and search logic
  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = 
        emp.employeeId?.toLowerCase().includes(searchLower) ||
        `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(searchLower) ||
        emp.companyEmail?.toLowerCase().includes(searchLower) ||
        emp.contactNumber?.includes(searchTerm);

      const matchesDepartment = filters.departments.length === 0 || filters.departments.includes(emp.department);
      const matchesRole = filters.roles.length === 0 || filters.roles.includes(emp.role);
      const matchesStatus = filters.statuses.length === 0 || 
        filters.statuses.some(status => status === 'active' ? emp.isActive : !emp.isActive);

      return matchesSearch && matchesDepartment && matchesRole && matchesStatus;
    });
  }, [employees, searchTerm, filters]);

  // Sort logic
  const sortedEmployees = useMemo(() => {
    if (!sortConfig.key) return filteredEmployees;

    const sorted = [...filteredEmployees].sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];

      // Handle nested values for name
      if (sortConfig.key === 'name') {
        aValue = `${a.firstName} ${a.lastName}`;
        bValue = `${b.firstName} ${b.lastName}`;
      }

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });

    return sorted;
  }, [filteredEmployees, sortConfig]);

  // Pagination calculations
  const totalPages = Math.ceil(sortedEmployees.length / itemsPerPage);
  const paginatedEmployees = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return sortedEmployees.slice(startIndex, endIndex);
  }, [sortedEmployees, currentPage, itemsPerPage]);

  // Load allocation statistics only for visible employees on current page
  useEffect(() => {
    if (showAllocationInfo && paginatedEmployees.length > 0) {
      loadAllocationData();
    }
  }, [paginatedEmployees, showAllocationInfo]);

  const loadAllocationData = async () => {
    if (paginatedEmployees.length === 0) return;

    setLoadingAllocations(true);
    try {
      const summaries = { ...allocationSummaries };
      // Load allocations only for currently visible employees
      await Promise.all(
        paginatedEmployees.map(async (emp) => {
          // Skip if already loaded
          if (summaries[emp.id]) return;

          try {
            const summary = await resourceAllocationApi.getEmployeeAllocationSummary(emp.id);
            summaries[emp.id] = summary;
          } catch (err) {
            console.error(`Failed to load allocation for employee ${emp.id}:`, err);
            summaries[emp.id] = null;
          }
        })
      );
      setAllocationSummaries(summaries);
    } catch (err) {
      console.error('Failed to load allocation data:', err);
    } finally {
      setLoadingAllocations(false);
    }
  };

  const handleSort = (key) => {
    setSortConfig(prevConfig => ({
      key,
      direction: prevConfig.key === key && prevConfig.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  const toggleColumn = (columnKey) => {
    setVisibleColumns(prev => ({
      ...prev,
      [columnKey]: !prev[columnKey]
    }));
  };

  const resetFilters = () => {
    setFilters({
      departments: [],
      roles: [],
      statuses: [],
    });
  };

  const handleExport = () => {
    if (sortedEmployees.length === 0) {
      alert('No data to export');
      return;
    }

    // Create CSV headers based on visible columns
    const headers = [];
    if (visibleColumns.employeeId) headers.push('Employee ID');
    if (visibleColumns.name) headers.push('Name');
    if (visibleColumns.role) headers.push('Role');
    if (visibleColumns.department) headers.push('Department');
    if (visibleColumns.status) headers.push('Status');
    if (visibleColumns.experience) headers.push('Experience');
    if (visibleColumns.allocation && showAllocationInfo) headers.push('Allocation %');
    if (visibleColumns.allocationStatus && showAllocationInfo) headers.push('Allocation Status');

    // Create CSV rows
    const rows = sortedEmployees.map(emp => {
      const row = [];
      if (visibleColumns.employeeId) row.push(emp.employeeId || '');
      if (visibleColumns.name) row.push(`${emp.firstName} ${emp.lastName}` || '');
      if (visibleColumns.role) row.push(emp.role || '');
      if (visibleColumns.department) row.push(emp.department || '');
      if (visibleColumns.status) row.push(emp.isActive ? 'Active' : 'Inactive');
      if (visibleColumns.experience) row.push(`${emp.experienceYears}y ${emp.experienceMonths}m`);
      if (visibleColumns.allocation && showAllocationInfo) {
        const summary = allocationSummaries[emp.id];
        row.push(summary ? `${summary.currentAllocationPercentage}%` : '-');
      }
      if (visibleColumns.allocationStatus && showAllocationInfo) {
        const summary = allocationSummaries[emp.id];
        if (summary) {
          if (summary.isBench) {
            const age = summary.benchAgeDays != null ? ` (${formatBenchAge(summary.benchAgeDays)})` : '';
            row.push(`On Bench${age}`);
          }
          else if (summary.isFullyAllocated) row.push('Fully Allocated');
          else row.push('Partially Allocated');
        } else {
          row.push('-');
        }
      }
      return row;
    });

    // Combine headers and rows
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `employees_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const SortIcon = ({ column }) => {
    if (sortConfig.key !== column) return <div className="w-4 h-4" />;
    return sortConfig.direction === 'asc' ? 
      <ChevronUp className="w-4 h-4" /> : 
      <ChevronDown className="w-4 h-4" />;
  };

  const SortButton = ({ column, label }) => (
    <button
      onClick={() => handleSort(column)}
      className="flex items-center gap-1 hover:text-indigo-600 transition-colors"
    >
      {label}
      <SortIcon column={column} />
    </button>
  );

  return (
    <div>
      {/* Header Section */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Employee Management</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage and track all your employees</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onImport}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Upload size={18} />
              IMPORT
            </button>
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <Download size={18} />
              EXPORT
            </button>
            <button
              onClick={onAdd}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <Plus size={18} />
              Add Employee
            </button>
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="flex items-center gap-4 bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            {/* Columns Menu */}
            <div className="relative">
              <button
                onClick={() => setShowColumnsMenu(!showColumnsMenu)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
              >
                <Columns size={18} />
                COLUMNS
              </button>
              {showColumnsMenu && (
                <div className="absolute top-full left-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                  <div className="p-3">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-gray-700">Toggle Columns</h3>
                      <button
                        onClick={() => setShowColumnsMenu(false)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <div className="space-y-2">
                      {[
                        { key: 'employeeId', label: 'Employee ID' },
                        { key: 'name', label: 'Name' },
                        { key: 'role', label: 'Role' },
                        { key: 'department', label: 'Department' },
                        { key: 'status', label: 'Status' },
                        { key: 'experience', label: 'Experience' },
                        ...(showAllocationInfo ? [
                          { key: 'allocation', label: 'Allocation %' },
                          { key: 'allocationStatus', label: 'Allocation Status' }
                        ] : [])
                      ].map(({ key, label }) => (
                        <label key={key} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
                          <input
                            type="checkbox"
                            checked={visibleColumns[key]}
                            onChange={() => toggleColumn(key)}
                            className="rounded text-indigo-600 focus:ring-indigo-500"
                          />
                          <span className="text-sm text-gray-700">{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Filters Menu */}
            <div className="relative">
              <button
                onClick={() => setShowFiltersMenu(!showFiltersMenu)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
              >
                <Filter size={18} />
                FILTERS
                {(filters.departments.length > 0 || filters.roles.length > 0 || filters.statuses.length > 0) && (
                  <span className="ml-1 px-1.5 py-0.5 bg-indigo-100 text-indigo-700 text-xs rounded-full">
                    Active
                  </span>
                )}
              </button>
              {showFiltersMenu && (
                <div className="absolute top-full left-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-semibold text-gray-700">Filter Employees</h3>
                      <button
                        onClick={() => setShowFiltersMenu(false)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="space-y-4">
                      {/* Department Filter */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Department
                        </label>
                        <MultiSelectFilter
                          placeholder="All Departments"
                          options={departments}
                          selectedValues={filters.departments}
                          onChange={(selected) => setFilters({ ...filters, departments: selected })}
                        />
                      </div>

                      {/* Role Filter */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Role
                        </label>
                        <MultiSelectFilter
                          placeholder="All Roles"
                          options={roles}
                          selectedValues={filters.roles}
                          onChange={(selected) => setFilters({ ...filters, roles: selected })}
                        />
                      </div>

                      {/* Status Filter */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Employment Status
                        </label>
                        <MultiSelectFilter
                          placeholder="All Status"
                          options={['active', 'inactive']}
                          selectedValues={filters.statuses}
                          onChange={(selected) => setFilters({ ...filters, statuses: selected })}
                        />
                      </div>

                      {/* Reset Button */}
                      <button
                        onClick={resetFilters}
                        className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
                      >
                        Reset Filters
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search employees..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
          </div>
        </div>
      </div>

      {/* Results Count - always reserve space to prevent layout shift */}
      <div className="mb-3 text-sm text-gray-600 dark:text-gray-400" style={{ minHeight: '1.25rem' }}>
        {!loading && sortedEmployees.length > 0 && (
          <>Showing <span className="font-semibold">{sortedEmployees.length}</span> of <span className="font-semibold">{employees.length}</span> employees</>
        )}
      </div>

      {/* Employees Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
              <tr>
                {visibleColumns.employeeId && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                    <SortButton column="employeeId" label="Emp ID" />
                  </th>
                )}
                {visibleColumns.name && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                    <SortButton column="name" label="Name" />
                  </th>
                )}
                {visibleColumns.role && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                    <SortButton column="role" label="Role" />
                  </th>
                )}
                {visibleColumns.department && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                    <SortButton column="department" label="Department" />
                  </th>
                )}
                {visibleColumns.status && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                    <SortButton column="isActive" label="Status" />
                  </th>
                )}
                {visibleColumns.experience && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                    <SortButton column="experienceYears" label="Experience" />
                  </th>
                )}
                {visibleColumns.allocation && showAllocationInfo && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                    <div className="flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      Allocation
                    </div>
                  </th>
                )}
                {visibleColumns.allocationStatus && showAllocationInfo && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Allocation Status</th>
                )}
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {loading ? (
                [...Array(itemsPerPage)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {visibleColumns.employeeId && (
                      <td className="px-4 py-3"><div className="h-4 w-16 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                    )}
                    {visibleColumns.name && (
                      <td className="px-4 py-3"><div className="h-4 w-28 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                    )}
                    {visibleColumns.role && (
                      <td className="px-4 py-3"><div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                    )}
                    {visibleColumns.department && (
                      <td className="px-4 py-3"><div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                    )}
                    {visibleColumns.status && (
                      <td className="px-4 py-3"><div className="h-6 w-16 bg-gray-200 dark:bg-gray-700 rounded-full" /></td>
                    )}
                    {visibleColumns.experience && (
                      <td className="px-4 py-3"><div className="h-4 w-14 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                    )}
                    {visibleColumns.allocation && showAllocationInfo && (
                      <td className="px-4 py-3"><div className="h-4 w-12 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                    )}
                    {visibleColumns.allocationStatus && showAllocationInfo && (
                      <td className="px-4 py-3"><div className="h-6 w-24 bg-gray-200 dark:bg-gray-700 rounded-full" /></td>
                    )}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded" />
                        <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded" />
                        <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded" />
                      </div>
                    </td>
                  </tr>
                ))
              ) : paginatedEmployees.length === 0 ? (
                <tr>
                  <td colSpan="10" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    {searchTerm || filters.departments.length > 0 || filters.roles.length > 0 || filters.statuses.length > 0 ?
                      'No employees found matching your filters.' :
                      'No employees yet. Click "Add Employee" to get started.'}
                  </td>
                </tr>
              ) : (
                paginatedEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    {visibleColumns.employeeId && (
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 font-medium">{emp.employeeId}</td>
                    )}
                    {visibleColumns.name && (
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 font-medium">
                        {emp.firstName} {emp.lastName}
                      </td>
                    )}
                    {visibleColumns.role && (
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{emp.role}</td>
                    )}
                    {visibleColumns.department && (
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{emp.department}</td>
                    )}
                    {visibleColumns.status && (
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            emp.isActive ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                          }`}
                        >
                          {emp.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    )}
                    {visibleColumns.experience && (
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        {emp.experienceYears}y {emp.experienceMonths}m
                      </td>
                    )}
                    {visibleColumns.allocation && showAllocationInfo && (
                      <td className="px-4 py-3">
                        {loadingAllocations ? (
                          <span className="text-xs text-gray-400">Loading...</span>
                        ) : (
                          <span className="font-medium text-indigo-600">{getAllocationPercentage(emp.id)}</span>
                        )}
                      </td>
                    )}
                    {visibleColumns.allocationStatus && showAllocationInfo && (
                      <td className="px-4 py-3">
                        {loadingAllocations ? (
                          <span className="text-xs text-gray-400">Loading...</span>
                        ) : (
                          getAllocationBadge(emp.id)
                        )}
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <TableActionButtons
                        onView={() => onView && onView(emp)}
                        onEdit={() => onEdit(emp)}
                        onDelete={() => onDelete(emp.id)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && sortedEmployees.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={sortedEmployees.length}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
        )}
      </div>
    </div>
  );
};

export default EmployeesGrid;
