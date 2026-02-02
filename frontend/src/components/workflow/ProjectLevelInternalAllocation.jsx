import React, { useState, useEffect } from 'react';
import { Users, CheckCircle, Search, X, AlertCircle, Plus, Trash2 } from 'lucide-react';
import { authFetch } from '@/utils/authFetch';

const ProjectLevelInternalAllocation = ({ projectId, onComplete, onProceedToHiring }) => {
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [selectedAllocations, setSelectedAllocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAllocationForm, setShowAllocationForm] = useState(false);

  useEffect(() => {
    fetchBenchEmployees();
  }, []);

  useEffect(() => {
    filterEmployees();
  }, [employees, searchTerm]);

  const fetchBenchEmployees = async () => {
    setLoading(true);
    try {
      const response = await authFetch(`/api/resource-allocations/bench?_t=${Date.now()}`);
      if (response.ok) {
        const data = await response.json();

        // Transform employee data
        const transformedData = data.map(emp => ({
          id: emp.id,
          name: `${emp.firstName} ${emp.lastName}`,
          email: emp.companyEmail || emp.personalEmail,
          designation: emp.designation || emp.role,
          skills: emp.coreSkills ? emp.coreSkills.split(',').map(s => s.trim()) : [],
          employeeId: emp.employeeId,
          department: emp.department,
          experienceYears: emp.experienceYears,
          primaryTechnology: emp.primaryTechnology,
        }));

        setEmployees(transformedData);
      }
    } catch (error) {
      console.error('Error fetching bench employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterEmployees = () => {
    let filtered = [...employees];

    if (searchTerm) {
      filtered = filtered.filter(emp =>
        emp.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.designation?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.skills?.some(skill => skill.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    setFilteredEmployees(filtered);
  };

  const addAllocation = (employee) => {
    // Check if already allocated
    if (selectedAllocations.some(a => a.employeeId === employee.id)) {
      alert('This employee is already added to allocations');
      return;
    }

    setSelectedAllocations([
      ...selectedAllocations,
      {
        employeeId: employee.id,
        employeeName: employee.name,
        employeeEmail: employee.email,
        designation: employee.designation,
        skills: employee.skills,
        role: '',
        allocationPercentage: 100,
        startDate: '',
        endDate: '',
      }
    ]);
    setShowAllocationForm(false);
  };

  const removeAllocation = (employeeId) => {
    setSelectedAllocations(selectedAllocations.filter(a => a.employeeId !== employeeId));
  };

  const updateAllocation = (employeeId, field, value) => {
    setSelectedAllocations(selectedAllocations.map(a =>
      a.employeeId === employeeId ? { ...a, [field]: value } : a
    ));
  };

  const handleCompleteAllocation = () => {
    if (selectedAllocations.length === 0) {
      alert('Please allocate at least one resource or proceed to external hiring.');
      return;
    }

    // Validate all allocations have required fields
    const incomplete = selectedAllocations.filter(a => !a.role || !a.startDate || !a.endDate);
    if (incomplete.length > 0) {
      alert('Please fill in Role, Start Date, and End Date for all allocations.');
      return;
    }

    const confirmed = window.confirm(
      `Confirm allocation of ${selectedAllocations.length} resource(s)?\n\nThis will complete the internal allocation process.`
    );

    if (confirmed) {
      onComplete(selectedAllocations);
    }
  };

  const handleProceedToHiring = () => {
    const confirmed = window.confirm(
      selectedAllocations.length > 0
        ? `You have allocated ${selectedAllocations.length} resource(s) internally.\n\nProceed to external hiring for additional resources?`
        : 'No internal resources allocated.\n\nProceed to external hiring?'
    );

    if (confirmed) {
      onProceedToHiring(selectedAllocations);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">Loading bench resources...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-lg font-semibold text-gray-900">Internal Resource Allocation</h4>
          <p className="text-sm text-gray-500 mt-1">
            Allocate resources from the bench to this project
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">
            {employees.length} resource{employees.length !== 1 ? 's' : ''} available
          </span>
        </div>
      </div>

      {/* Current Allocations */}
      {selectedAllocations.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h5 className="text-sm font-semibold text-green-900 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Resources Allocated ({selectedAllocations.length})
            </h5>
          </div>
          <div className="space-y-3">
            {selectedAllocations.map((allocation) => (
              <div key={allocation.employeeId} className="bg-white rounded-lg p-3 border border-green-200">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-medium text-gray-900">{allocation.employeeName}</p>
                    <p className="text-xs text-gray-500">{allocation.designation}</p>
                  </div>
                  <button
                    onClick={() => removeAllocation(allocation.employeeId)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Role/Position *</label>
                    <input
                      type="text"
                      value={allocation.role}
                      onChange={(e) => updateAllocation(allocation.employeeId, 'role', e.target.value)}
                      placeholder="e.g., Senior Developer"
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Allocation %</label>
                    <input
                      type="number"
                      value={allocation.allocationPercentage}
                      onChange={(e) => updateAllocation(allocation.employeeId, 'allocationPercentage', parseInt(e.target.value))}
                      min="1"
                      max="100"
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Start Date *</label>
                    <input
                      type="date"
                      value={allocation.startDate}
                      onChange={(e) => updateAllocation(allocation.employeeId, 'startDate', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">End Date *</label>
                    <input
                      type="date"
                      value={allocation.endDate}
                      onChange={(e) => updateAllocation(allocation.employeeId, 'endDate', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Resource Button */}
      {!showAllocationForm && (
        <button
          onClick={() => setShowAllocationForm(true)}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-blue-400 hover:text-blue-600 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Resource from Bench
        </button>
      )}

      {/* Resource Selection */}
      {showAllocationForm && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h5 className="text-sm font-semibold text-blue-900">Select Resource from Bench</h5>
            <button
              onClick={() => setShowAllocationForm(false)}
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
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, email, designation, or skills..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
            />
          </div>

          {/* Employee List */}
          <div className="max-h-80 overflow-y-auto space-y-2">
            {filteredEmployees.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-sm font-medium text-gray-700 mb-1">
                  {searchTerm ? 'No matching employees found' : 'No employees available on bench'}
                </p>
              </div>
            ) : (
              filteredEmployees.map((employee) => {
                const isAllocated = selectedAllocations.some(a => a.employeeId === employee.id);

                return (
                  <div
                    key={employee.id}
                    onClick={() => !isAllocated && addAllocation(employee)}
                    className={`p-3 border rounded-lg cursor-pointer transition-all ${
                      isAllocated
                        ? 'border-gray-200 bg-gray-100 cursor-not-allowed opacity-50'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h6 className="text-sm font-semibold text-gray-900">
                            {employee.name}
                          </h6>
                          {isAllocated && (
                            <CheckCircle className="w-4 h-4 text-green-600" />
                          )}
                        </div>
                        <p className="text-xs text-gray-600 mt-0.5">
                          {employee.designation} • {employee.email}
                        </p>
                        {employee.skills && employee.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {employee.skills.slice(0, 5).map((skill, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full"
                              >
                                {skill}
                              </span>
                            ))}
                            {employee.skills.length > 5 && (
                              <span className="text-xs text-gray-500">
                                +{employee.skills.length - 5} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-between pt-4 border-t border-gray-200">
        <div className="text-sm text-gray-600">
          {selectedAllocations.length > 0 ? (
            <span className="text-green-700 font-medium">
              ✓ {selectedAllocations.length} resource{selectedAllocations.length !== 1 ? 's' : ''} allocated
            </span>
          ) : (
            <span>No resources allocated yet</span>
          )}
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleProceedToHiring}
            className="px-4 py-2 border border-orange-300 bg-orange-50 text-orange-700 rounded-lg text-sm font-medium hover:bg-orange-100 transition-colors"
          >
            Proceed to External Hiring
          </button>
          <button
            onClick={handleCompleteAllocation}
            disabled={selectedAllocations.length === 0}
            className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Complete Allocation ({selectedAllocations.length})
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProjectLevelInternalAllocation;
