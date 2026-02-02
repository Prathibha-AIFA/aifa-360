import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Download, Edit, Trash2, Eye, Columns, Filter, GitBranch, X } from 'lucide-react';
import { projectsApi } from '@/utils/projectsApi';
import { authFetch } from '@/utils/authFetch';
import ErrorDisplay from '@/components/common/Loading/ErrorDisplay';
import WorkflowStatusIcon from '@/components/workflow/WorkflowStatusIcon';
import Pagination from '@/components/common/Pagination/Pagination';

const ProjectsList = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [workflowStatuses, setWorkflowStatuses] = useState({});

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    id: true,
    title: true,
    clientName: true,
    clientManager: true,
    startDate: true,
    endDate: true,
    status: true
  });
  const [showColumnsMenu, setShowColumnsMenu] = useState(false);

  // Filter state
  const [showFiltersMenu, setShowFiltersMenu] = useState(false);
  const [filters, setFilters] = useState({
    status: 'all', // all, NOT_STARTED, IN_PROGRESS, COMPLETED, REJECTED
    startDateFrom: '',
    startDateTo: '',
    endDateFrom: '',
    endDateTo: ''
  });

  useEffect(() => {
    loadProjects();
  }, []);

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

  const loadProjects = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await projectsApi.getAll();
      setProjects(data);
      setLoading(false);
      // Workflow statuses will be loaded per page by the useEffect hook
    } catch (err) {
      setError('Failed to load projects. Please try again.');
      console.error('Error loading projects:', err);
      setLoading(false);
    }
  };

  const getWorkflowStatus = (workflow) => {
    if (!workflow) return 'NOT_STARTED';

    // Check if workflow is completed
    if (workflow.currentState === 'COMPLETED' || workflow.completedAt) {
      return 'COMPLETED';
    }

    // Check if workflow is rejected
    if (workflow.currentState === 'REJECTED') {
      return 'REJECTED';
    }

    // Check if there are pending actions (you can customize this logic based on your workflow states)
    if (workflow.currentState && workflow.currentState !== 'INITIATED') {
      return 'IN_PROGRESS';
    }

    return 'IN_PROGRESS';
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this project?')) return;

    try {
      await projectsApi.delete(id);
      await loadProjects();
    } catch (err) {
      alert('Failed to delete project. Please try again.');
      console.error('Error deleting project:', err);
    }
  };

  const handleExport = () => {
    // Get the filtered projects for export
    const dataToExport = filteredProjects;

    if (dataToExport.length === 0) {
      alert('No data to export');
      return;
    }

    // Create CSV headers based on visible columns
    const headers = [];
    if (visibleColumns.id) headers.push('Project ID');
    if (visibleColumns.title) headers.push('Project Title');
    if (visibleColumns.clientName) headers.push('Client Name');
    if (visibleColumns.clientManager) headers.push('Client Manager');
    if (visibleColumns.startDate) headers.push('Start Date');
    if (visibleColumns.endDate) headers.push('End Date');
    if (visibleColumns.status) headers.push('Workflow Status');

    // Create CSV rows
    const rows = dataToExport.map(project => {
      const row = [];
      if (visibleColumns.id) row.push(project.projectId || '');
      if (visibleColumns.title) row.push(project.projectTitle || '');
      if (visibleColumns.clientName) row.push(project.clientName || '');
      if (visibleColumns.clientManager) row.push(project.clientManager || '');
      if (visibleColumns.startDate) row.push(project.projectStartDate ? new Date(project.projectStartDate).toLocaleDateString() : '');
      if (visibleColumns.endDate) row.push(project.projectEndDate ? new Date(project.projectEndDate).toLocaleDateString() : '');
      if (visibleColumns.status) row.push(workflowStatuses[project.id] || 'NOT_STARTED');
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
    link.setAttribute('download', `projects_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const toggleColumn = (columnKey) => {
    setVisibleColumns(prev => ({
      ...prev,
      [columnKey]: !prev[columnKey]
    }));
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const resetFilters = () => {
    setFilters({
      status: 'all',
      startDateFrom: '',
      startDateTo: '',
      endDateFrom: '',
      endDateTo: ''
    });
  };

  const filteredProjects = useMemo(() => {
    return projects.filter(project => {
      // Search filter
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = (
        project.projectId?.toLowerCase().includes(searchLower) ||
        project.projectTitle?.toLowerCase().includes(searchLower) ||
        project.clientName?.toLowerCase().includes(searchLower) ||
        project.clientManager?.toLowerCase().includes(searchLower)
      );

      if (!matchesSearch) return false;

      // Status filter
      if (filters.status !== 'all') {
        const projectStatus = workflowStatuses[project.id] || 'NOT_STARTED';
        if (projectStatus !== filters.status) return false;
      }

      // Start date filter
      if (filters.startDateFrom && project.projectStartDate) {
        const startDate = new Date(project.projectStartDate);
        const filterDate = new Date(filters.startDateFrom);
        if (startDate < filterDate) return false;
      }
      if (filters.startDateTo && project.projectStartDate) {
        const startDate = new Date(project.projectStartDate);
        const filterDate = new Date(filters.startDateTo);
        if (startDate > filterDate) return false;
      }

      // End date filter
      if (filters.endDateFrom && project.projectEndDate) {
        const endDate = new Date(project.projectEndDate);
        const filterDate = new Date(filters.endDateFrom);
        if (endDate < filterDate) return false;
      }
      if (filters.endDateTo && project.projectEndDate) {
        const endDate = new Date(project.projectEndDate);
        const filterDate = new Date(filters.endDateTo);
        if (endDate > filterDate) return false;
      }

      return true;
    });
  }, [projects, searchTerm, filters, workflowStatuses]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage);
  const paginatedProjects = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredProjects.slice(startIndex, endIndex);
  }, [filteredProjects, currentPage, itemsPerPage]);

  // Load workflow statuses only for visible projects on the current page
  useEffect(() => {
    if (paginatedProjects.length === 0) return;

    // Check which projects don't have workflow status yet
    const projectsNeedingStatus = paginatedProjects.filter(
      project => !(project.id in workflowStatuses)
    );

    if (projectsNeedingStatus.length > 0) {
      loadWorkflowStatusesForProjects(projectsNeedingStatus);
    }
  }, [paginatedProjects]);

  const loadWorkflowStatusesForProjects = async (projectsList) => {
    const results = await Promise.all(
      projectsList.map(async (project) => {
        try {
          const response = await authFetch(`/api/workflow/project/${project.id}`);
          const workflows = await response.json();

          if (workflows && workflows.length > 0) {
            return { id: project.id, status: getWorkflowStatus(workflows[0]) };
          }
          return { id: project.id, status: 'NOT_STARTED' };
        } catch (error) {
          console.error(`Error fetching workflow for project ${project.id}:`, error);
          return { id: project.id, status: 'NOT_STARTED' };
        }
      })
    );

    // Batch all status updates into a single state change
    setWorkflowStatuses(prev => {
      const updated = { ...prev };
      results.forEach(({ id, status }) => {
        updated[id] = status;
      });
      return updated;
    });
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  if (error) {
    return (
      <div className="p-6">
        <ErrorDisplay message={error} onRetry={loadProjects} />
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header Section */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Projects Data</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage and track all your projects</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <Download size={18} />
              EXPORT
            </button>
            <button
              onClick={() => navigate('/projects/new')}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <Plus size={18} />
              Create Project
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
                      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Toggle Columns</h3>
                      <button
                        onClick={() => setShowColumnsMenu(false)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <div className="space-y-2">
                      {[
                        { key: 'id', label: 'Project ID' },
                        { key: 'title', label: 'Project Title' },
                        { key: 'clientName', label: 'Client Name' },
                        { key: 'clientManager', label: 'Client Manager' },
                        { key: 'startDate', label: 'Start Date' },
                        { key: 'endDate', label: 'End Date' },
                        { key: 'status', label: 'Status' }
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
                {(filters.status !== 'all' ||
                  filters.startDateFrom || filters.startDateTo || filters.endDateFrom || filters.endDateTo) && (
                  <span className="ml-1 px-1.5 py-0.5 bg-indigo-100 text-indigo-700 text-xs rounded-full">
                    Active
                  </span>
                )}
              </button>
              {showFiltersMenu && (
                <div className="absolute top-full left-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-semibold text-gray-700">Filter Projects</h3>
                      <button
                        onClick={() => setShowFiltersMenu(false)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="space-y-4">
                      {/* Status Filter */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Workflow Status
                        </label>
                        <select
                          value={filters.status}
                          onChange={(e) => handleFilterChange('status', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                        >
                          <option value="all">All Statuses</option>
                          <option value="NOT_STARTED">Not Started</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="COMPLETED">Completed</option>
                          <option value="REJECTED">Rejected</option>
                        </select>
                      </div>

                      {/* Start Date Range */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Start Date Range
                        </label>
                        <div className="space-y-2">
                          <input
                            type="date"
                            value={filters.startDateFrom}
                            onChange={(e) => handleFilterChange('startDateFrom', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                            placeholder="From"
                          />
                          <input
                            type="date"
                            value={filters.startDateTo}
                            onChange={(e) => handleFilterChange('startDateTo', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                            placeholder="To"
                          />
                        </div>
                      </div>

                      {/* End Date Range */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          End Date Range
                        </label>
                        <div className="space-y-2">
                          <input
                            type="date"
                            value={filters.endDateFrom}
                            onChange={(e) => handleFilterChange('endDateFrom', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                            placeholder="From"
                          />
                          <input
                            type="date"
                            value={filters.endDateTo}
                            onChange={(e) => handleFilterChange('endDateTo', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                            placeholder="To"
                          />
                        </div>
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
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
          </div>
        </div>
      </div>

      {/* Results Count - always reserve space to prevent layout shift */}
      <div className="mb-3 text-sm text-gray-600 dark:text-gray-400" style={{ minHeight: '1.25rem' }}>
        {!loading && filteredProjects.length > 0 && (
          <>Showing <span className="font-semibold">{filteredProjects.length}</span> of <span className="font-semibold">{projects.length}</span> projects</>
        )}
      </div>

      {/* Projects Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
              <tr>
                {visibleColumns.id && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">ID</th>
                )}
                {visibleColumns.title && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Project Title</th>
                )}
                {visibleColumns.clientName && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Client Name</th>
                )}
                {visibleColumns.clientManager && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Client Manager</th>
                )}
                {visibleColumns.startDate && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Start Date</th>
                )}
                {visibleColumns.endDate && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">End Date</th>
                )}
                {visibleColumns.status && (
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Status</th>
                )}
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {loading ? (
                [...Array(itemsPerPage)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {visibleColumns.id && (
                      <td className="px-4 py-3"><div className="h-4 w-16 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                    )}
                    {visibleColumns.title && (
                      <td className="px-4 py-3"><div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                    )}
                    {visibleColumns.clientName && (
                      <td className="px-4 py-3"><div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                    )}
                    {visibleColumns.clientManager && (
                      <td className="px-4 py-3"><div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                    )}
                    {visibleColumns.startDate && (
                      <td className="px-4 py-3"><div className="h-4 w-20 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                    )}
                    {visibleColumns.endDate && (
                      <td className="px-4 py-3"><div className="h-4 w-20 bg-gray-200 dark:bg-gray-700 rounded" /></td>
                    )}
                    {visibleColumns.status && (
                      <td className="px-4 py-3"><div className="h-6 w-20 bg-gray-200 dark:bg-gray-700 rounded-full" /></td>
                    )}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded" />
                        <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded" />
                        <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded" />
                        <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded" />
                      </div>
                    </td>
                  </tr>
                ))
              ) : paginatedProjects.length === 0 ? (
                <tr>
                  <td colSpan="10" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    {searchTerm || filters.status !== 'all' ?
                      'No projects found matching your filters.' :
                      'No projects yet. Click "Create Project" to get started.'}
                  </td>
                </tr>
              ) : (
                paginatedProjects.map((project) => (
                  <tr key={project.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    {visibleColumns.id && (
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100">{project.projectId}</td>
                    )}
                    {visibleColumns.title && (
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 font-medium">{project.projectTitle}</td>
                    )}
                    {visibleColumns.clientName && (
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{project.clientName || '--'}</td>
                    )}
                    {visibleColumns.clientManager && (
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{project.clientManager || '--'}</td>
                    )}
                    {visibleColumns.startDate && (
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        {project.projectStartDate ? new Date(project.projectStartDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }) : '--'}
                      </td>
                    )}
                    {visibleColumns.endDate && (
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        {project.projectEndDate ? new Date(project.projectEndDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }) : '--'}
                      </td>
                    )}
                    {visibleColumns.status && (
                      <td className="px-4 py-3">
                        {project.id in workflowStatuses ? (
                          <WorkflowStatusIcon
                            status={workflowStatuses[project.id]}
                            onClick={() => navigate(`/projects/${project.id}/view`)}
                          />
                        ) : (
                          <span className="text-xs text-gray-400">Loading...</span>
                        )}
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/projects/${project.id}/workflow`)}
                          className="p-1.5 text-purple-600 hover:bg-purple-50 rounded transition-colors"
                          title="Manage Workflow"
                        >
                          <GitBranch size={16} />
                        </button>
                        <button
                          onClick={() => navigate(`/projects/${project.id}/view`)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="View"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => navigate(`/projects/${project.id}/edit`)}
                          className="p-1.5 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                          title="Edit"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(project.id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && filteredProjects.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredProjects.length}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
        )}
      </div>
    </div>
  );
};

export default ProjectsList;
