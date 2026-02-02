import React, { useState, useEffect, useMemo } from 'react';
import { X, Search, Users, CheckCircle, Plus, Trash2, AlertCircle, Briefcase } from 'lucide-react';
import { resourceAllocationApi } from '@/utils/resourceAllocationApi';
import { authFetch } from '@/utils/authFetch';

const NewAllocationModal = ({ onClose, onSave, preselectedEmployeeId = null }) => {
  const [projects, setProjects] = useState([]);
  const [availableEmployees, setAvailableEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Selected project
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [projectSearch, setProjectSearch] = useState('');

  // Allocation selections
  const [selectedAllocations, setSelectedAllocations] = useState([]);
  const [showEmployeeSelector, setShowEmployeeSelector] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [projectsRes, employeesData] = await Promise.all([
        authFetch('/api/roles/projects'),
        resourceAllocationApi.getAvailableEmployees(),
      ]);
      if (!projectsRes.ok) throw new Error('Failed to fetch projects');
      const projectsData = await projectsRes.json();
      setProjects(Array.isArray(projectsData) ? projectsData : []);
      setAvailableEmployees(employeesData);

      // If preselected employee, auto-add them
      if (preselectedEmployeeId) {
        const emp = employeesData.find(e => e.employee.id === preselectedEmployeeId);
        if (emp) {
          addEmployeeToAllocation(emp);
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const filteredProjects = useMemo(() => {
    if (!projectSearch) return projects;
    const term = projectSearch.toLowerCase();
    return projects.filter(p =>
      p.projectName?.toLowerCase().includes(term) ||
      p.clientName?.toLowerCase().includes(term) ||
      p.projectId?.toLowerCase().includes(term)
    );
  }, [projects, projectSearch]);

  const filteredEmployees = useMemo(() => {
    let filtered = availableEmployees.filter(
      e => !selectedAllocations.some(a => a.employeeId === e.employee.id)
    );
    if (employeeSearch) {
      const term = employeeSearch.toLowerCase();
      filtered = filtered.filter(e =>
        `${e.employee.firstName} ${e.employee.lastName}`.toLowerCase().includes(term) ||
        e.employee.employeeId?.toLowerCase().includes(term) ||
        e.employee.role?.toLowerCase().includes(term) ||
        e.employee.department?.toLowerCase().includes(term) ||
        e.employee.primaryTechnology?.toLowerCase().includes(term) ||
        e.employee.coreSkills?.toLowerCase().includes(term)
      );
    }
    return filtered;
  }, [availableEmployees, selectedAllocations, employeeSearch]);

  const addEmployeeToAllocation = (empData) => {
    setSelectedAllocations(prev => {
      if (prev.some(a => a.employeeId === empData.employee.id)) return prev;
      return [
        ...prev,
        {
          employeeId: empData.employee.id,
          employeeName: `${empData.employee.firstName} ${empData.employee.lastName}`,
          employeeIdCode: empData.employee.employeeId,
          designation: empData.employee.role || empData.employee.designation,
          department: empData.employee.department,
          primaryTechnology: empData.employee.primaryTechnology,
          skills: empData.employee.coreSkills ? empData.employee.coreSkills.split(',').map(s => s.trim()) : [],
          currentAllocation: empData.currentAllocation,
          availableCapacity: empData.availableCapacity,
          // Form fields
          role: '',
          allocationPercentage: Math.min(empData.availableCapacity, 100),
          startDate: '',
          endDate: '',
        },
      ];
    });
    setShowEmployeeSelector(false);
    setEmployeeSearch('');
  };

  const removeAllocation = (employeeId) => {
    setSelectedAllocations(prev => prev.filter(a => a.employeeId !== employeeId));
  };

  const updateAllocation = (employeeId, field, value) => {
    setSelectedAllocations(prev =>
      prev.map(a => {
        if (a.employeeId !== employeeId) return a;
        const updated = { ...a, [field]: value };
        // Cap allocation percentage at available capacity
        if (field === 'allocationPercentage') {
          updated.allocationPercentage = Math.min(Math.max(1, parseInt(value) || 1), a.availableCapacity);
        }
        return updated;
      })
    );
  };

  const validateAndSave = async () => {
    setError(null);

    if (!selectedProjectId) {
      setError('Please select a project');
      return;
    }
    if (selectedAllocations.length === 0) {
      setError('Please add at least one resource');
      return;
    }

    // Validate each allocation
    const incomplete = selectedAllocations.filter(a => !a.role || !a.startDate || !a.endDate);
    if (incomplete.length > 0) {
      setError('Please fill in Role, Start Date, and End Date for all resources');
      return;
    }

    // Validate date ranges
    const invalidDates = selectedAllocations.filter(a => new Date(a.startDate) > new Date(a.endDate));
    if (invalidDates.length > 0) {
      setError('End date must be after start date for all resources');
      return;
    }

    setSaving(true);
    try {
      const allocationsPayload = selectedAllocations.map(a => ({
        employeeId: a.employeeId,
        projectId: parseInt(selectedProjectId),
        allocationStartDate: a.startDate,
        allocationEndDate: a.endDate,
        allocationPercentage: a.allocationPercentage,
        role: a.role,
      }));

      await resourceAllocationApi.createBulk(allocationsPayload);
      onSave();
    } catch (err) {
      setError(err.message || 'Failed to create allocations');
    } finally {
      setSaving(false);
    }
  };

  const selectedProject = projects.find(p => p.id === parseInt(selectedProjectId));

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b flex items-center justify-between bg-gradient-to-r from-indigo-50 to-white">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">New Resource Allocation</h3>
            <p className="text-sm text-gray-500 mt-0.5">Assign available resources to a project</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="flex items-center gap-3 text-gray-600">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div>
                <span>Loading available resources...</span>
              </div>
            </div>
          ) : (
            <>
              {/* Error */}
              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                  <div className="text-sm text-red-700">{error}</div>
                </div>
              )}

              {/* Step 1: Project Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Briefcase className="w-4 h-4 inline mr-1.5 -mt-0.5" />
                  Select Project <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                >
                  <option value="">Choose a project...</option>
                  {projects.map(proj => (
                    <option key={proj.id} value={proj.id}>
                      {proj.projectId ? `${proj.projectId} - ` : ''}{proj.projectName} — {proj.clientName}
                    </option>
                  ))}
                </select>
                {selectedProject && (
                  <div className="mt-2 p-3 bg-indigo-50 border border-indigo-100 rounded-lg">
                    <div className="flex items-center gap-4 text-sm">
                      <span className="text-indigo-700 font-medium">{selectedProject.projectName}</span>
                      <span className="text-gray-500">Client: {selectedProject.clientName}</span>
                      {selectedProject.projectType && (
                        <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full text-xs">{selectedProject.projectType}</span>
                      )}
                      {selectedProject.status && (
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">{selectedProject.status}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Step 2: Selected Resources */}
              {selectedAllocations.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      Resources Selected ({selectedAllocations.length})
                    </h4>
                  </div>
                  <div className="space-y-3">
                    {selectedAllocations.map((allocation) => (
                      <div key={allocation.employeeId} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <p className="font-semibold text-gray-900">{allocation.employeeName}</p>
                            <p className="text-xs text-gray-500">
                              {allocation.employeeIdCode} • {allocation.designation || 'N/A'} • {allocation.department || 'N/A'}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <div className="text-xs text-gray-500">Current</div>
                              <span className={`text-sm font-semibold ${
                                allocation.currentAllocation === 0
                                  ? 'text-yellow-600'
                                  : 'text-blue-600'
                              }`}>
                                {allocation.currentAllocation}% used
                              </span>
                            </div>
                            <div className="text-right">
                              <div className="text-xs text-gray-500">Available</div>
                              <span className="text-sm font-semibold text-green-600">
                                {allocation.availableCapacity}%
                              </span>
                            </div>
                            <button
                              onClick={() => removeAllocation(allocation.employeeId)}
                              className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Allocation capacity bar */}
                        <div className="mb-3">
                          <div className="w-full bg-gray-100 rounded-full h-2">
                            <div className="flex h-2 rounded-full overflow-hidden">
                              <div
                                className="bg-blue-400"
                                style={{ width: `${allocation.currentAllocation}%` }}
                                title={`Currently allocated: ${allocation.currentAllocation}%`}
                              />
                              <div
                                className="bg-indigo-600"
                                style={{ width: `${allocation.allocationPercentage}%` }}
                                title={`New allocation: ${allocation.allocationPercentage}%`}
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-blue-400 inline-block"></span>
                              Existing ({allocation.currentAllocation}%)
                            </span>
                            <span className="flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-indigo-600 inline-block"></span>
                              New ({allocation.allocationPercentage}%)
                            </span>
                            <span className="flex items-center gap-1">
                              <span className="w-2 h-2 rounded-full bg-gray-200 inline-block"></span>
                              Remaining ({allocation.availableCapacity - allocation.allocationPercentage}%)
                            </span>
                          </div>
                        </div>

                        {/* Allocation details form */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Role/Position *</label>
                            <input
                              type="text"
                              value={allocation.role}
                              onChange={(e) => updateAllocation(allocation.employeeId, 'role', e.target.value)}
                              placeholder="e.g., Senior Developer"
                              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Allocation % (max {allocation.availableCapacity}%)
                            </label>
                            <input
                              type="number"
                              value={allocation.allocationPercentage}
                              onChange={(e) => updateAllocation(allocation.employeeId, 'allocationPercentage', e.target.value)}
                              min="1"
                              max={allocation.availableCapacity}
                              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Start Date *</label>
                            <input
                              type="date"
                              value={allocation.startDate}
                              onChange={(e) => updateAllocation(allocation.employeeId, 'startDate', e.target.value)}
                              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">End Date *</label>
                            <input
                              type="date"
                              value={allocation.endDate}
                              onChange={(e) => updateAllocation(allocation.employeeId, 'endDate', e.target.value)}
                              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Add Resource Button */}
              {!showEmployeeSelector && (
                <button
                  onClick={() => setShowEmployeeSelector(true)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-indigo-400 hover:text-indigo-600 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Add Available Resource
                </button>
              )}

              {/* Employee Selector */}
              {showEmployeeSelector && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h5 className="text-sm font-semibold text-blue-900">
                      Select Available Resources
                    </h5>
                    <button
                      onClick={() => { setShowEmployeeSelector(false); setEmployeeSearch(''); }}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Search */}
                  <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={employeeSearch}
                      onChange={(e) => setEmployeeSearch(e.target.value)}
                      placeholder="Search by name, ID, role, department, skills..."
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                      autoFocus
                    />
                  </div>

                  {/* Employee List */}
                  <div className="max-h-72 overflow-y-auto space-y-2">
                    {filteredEmployees.length === 0 ? (
                      <div className="text-center py-8">
                        <Users className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">
                          {employeeSearch ? 'No matching resources found' : 'All available resources have been added'}
                        </p>
                      </div>
                    ) : (
                      filteredEmployees.map((empData) => (
                        <div
                          key={empData.employee.id}
                          onClick={() => addEmployeeToAllocation(empData)}
                          className="p-3 bg-white border border-gray-200 rounded-lg cursor-pointer hover:border-blue-300 hover:bg-blue-50/50 transition-all"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h6 className="text-sm font-semibold text-gray-900">
                                  {empData.employee.firstName} {empData.employee.lastName}
                                </h6>
                                <span className="text-xs text-gray-400">{empData.employee.employeeId}</span>
                              </div>
                              <p className="text-xs text-gray-500 mt-0.5">
                                {empData.employee.role || 'N/A'} • {empData.employee.department || 'N/A'}
                                {empData.employee.primaryTechnology && ` • ${empData.employee.primaryTechnology}`}
                              </p>
                              {empData.employee.coreSkills && (
                                <div className="flex flex-wrap gap-1 mt-1.5">
                                  {empData.employee.coreSkills.split(',').slice(0, 4).map((skill, idx) => (
                                    <span key={idx} className="px-1.5 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                                      {skill.trim()}
                                    </span>
                                  ))}
                                  {empData.employee.coreSkills.split(',').length > 4 && (
                                    <span className="text-xs text-gray-400">
                                      +{empData.employee.coreSkills.split(',').length - 4} more
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="text-right ml-4 flex-shrink-0">
                              <div className="flex items-center gap-2">
                                {empData.currentAllocation === 0 ? (
                                  <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">
                                    On Bench
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                                    {empData.currentAllocation}% allocated
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-green-600 font-semibold mt-1">
                                {empData.availableCapacity}% available
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t bg-gray-50 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            {selectedAllocations.length > 0 ? (
              <span className="text-green-700 font-medium">
                {selectedAllocations.length} resource{selectedAllocations.length !== 1 ? 's' : ''} selected
              </span>
            ) : (
              <span>No resources selected</span>
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={validateAndSave}
              disabled={saving || loading || selectedAllocations.length === 0 || !selectedProjectId}
              className="px-5 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {saving ? 'Creating Allocations...' : `Create Allocation${selectedAllocations.length > 1 ? 's' : ''} (${selectedAllocations.length})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewAllocationModal;
