import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';

const AllocationFormModal = ({ allocation, employees, projects, onClose, onSave, loading = false }) => {
  const [formData, setFormData] = useState({
    employeeId: '',
    projectId: '',
    allocationStartDate: '',
    allocationEndDate: '',
    allocationPercentage: 100,
    role: '',
    responsibilities: '',
    remarks: '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [overlapWarning, setOverlapWarning] = useState(null);

  useEffect(() => {
    if (allocation) {
      setFormData({
        employeeId: allocation.employeeId || '',
        projectId: allocation.projectId || '',
        allocationStartDate: allocation.allocationStartDate
          ? new Date(allocation.allocationStartDate).toISOString().split('T')[0]
          : '',
        allocationEndDate: allocation.allocationEndDate
          ? new Date(allocation.allocationEndDate).toISOString().split('T')[0]
          : '',
        allocationPercentage: allocation.allocationPercentage || 100,
        role: allocation.role || '',
        responsibilities: allocation.responsibilities || '',
        remarks: allocation.remarks || '',
      });
    }
  }, [allocation]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.employeeId) newErrors.employeeId = 'Employee is required';
    if (!formData.projectId) newErrors.projectId = 'Project is required';
    if (!formData.allocationStartDate) newErrors.allocationStartDate = 'Start date is required';
    if (!formData.allocationEndDate) newErrors.allocationEndDate = 'End date is required';
    if (formData.allocationPercentage < 1 || formData.allocationPercentage > 100) {
      newErrors.allocationPercentage = 'Allocation must be between 1% and 100%';
    }

    if (formData.allocationStartDate && formData.allocationEndDate) {
      if (new Date(formData.allocationStartDate) > new Date(formData.allocationEndDate)) {
        newErrors.allocationEndDate = 'End date must be after start date';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setOverlapWarning(null);

    if (!validateForm()) return;

    setSaving(true);
    try {
      await onSave(formData);
    } catch (err) {
      // If error message contains "exceed 100%", show it as a warning
      if (err.message?.includes('exceed 100%')) {
        setOverlapWarning(err.message);
      } else {
        alert('Failed to save allocation: ' + err.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error for this field
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
    // Clear overlap warning when any field changes
    setOverlapWarning(null);
  };

  const selectedEmployee = employees.find((emp) => emp.id === parseInt(formData.employeeId));
  const selectedProject = projects.find((proj) => proj.id === parseInt(formData.projectId));

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <h3 className="text-lg font-semibold">
            {allocation?.id ? 'Edit Resource Allocation' : 'New Resource Allocation'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-6">
            {/* Loading State */}
            {loading && (
              <div className="flex items-center justify-center py-8">
                <div className="flex items-center gap-3 text-gray-600">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div>
                  <span>Loading employees and projects...</span>
                </div>
              </div>
            )}

            {/* Overlap Warning */}
            {overlapWarning && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="font-medium text-red-800">Allocation Conflict</div>
                  <div className="text-sm text-red-700 mt-1">{overlapWarning}</div>
                </div>
              </div>
            )}

            {/* Employee Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Employee <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.employeeId}
                onChange={(e) => handleChange('employeeId', e.target.value)}
                disabled={loading}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none ${
                  errors.employeeId ? 'border-red-500' : 'border-gray-200'
                } ${loading ? 'bg-gray-100 cursor-not-allowed' : ''}`}
              >
                <option value="">{loading ? 'Loading...' : 'Select an employee'}</option>
                {employees
                  .filter((emp) => emp.isActive)
                  .map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId}) - {emp.role}
                    </option>
                  ))}
              </select>
              {errors.employeeId && <p className="mt-1 text-sm text-red-600">{errors.employeeId}</p>}
              {selectedEmployee && (
                <p className="mt-1 text-xs text-gray-500">
                  {selectedEmployee.department} • {selectedEmployee.primaryTechnology || 'N/A'}
                </p>
              )}
            </div>

            {/* Project Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Project <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.projectId}
                onChange={(e) => handleChange('projectId', e.target.value)}
                disabled={loading}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none ${
                  errors.projectId ? 'border-red-500' : 'border-gray-200'
                } ${loading ? 'bg-gray-100 cursor-not-allowed' : ''}`}
              >
                <option value="">{loading ? 'Loading...' : 'Select a project'}</option>
                {projects.map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.projectName} - {proj.clientName}
                  </option>
                ))}
              </select>
              {errors.projectId && <p className="mt-1 text-sm text-red-600">{errors.projectId}</p>}
              {selectedProject && (
                <p className="mt-1 text-xs text-gray-500">
                  {selectedProject.projectType} • {selectedProject.status}
                </p>
              )}
            </div>

            {/* Date Range */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.allocationStartDate}
                  onChange={(e) => handleChange('allocationStartDate', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none ${
                    errors.allocationStartDate ? 'border-red-500' : 'border-gray-200'
                  }`}
                />
                {errors.allocationStartDate && (
                  <p className="mt-1 text-sm text-red-600">{errors.allocationStartDate}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.allocationEndDate}
                  onChange={(e) => handleChange('allocationEndDate', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none ${
                    errors.allocationEndDate ? 'border-red-500' : 'border-gray-200'
                  }`}
                />
                {errors.allocationEndDate && (
                  <p className="mt-1 text-sm text-red-600">{errors.allocationEndDate}</p>
                )}
              </div>
            </div>

            {/* Allocation Percentage */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Allocation Percentage <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={formData.allocationPercentage}
                  onChange={(e) => handleChange('allocationPercentage', parseInt(e.target.value))}
                  className="flex-1"
                />
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.allocationPercentage}
                  onChange={(e) => handleChange('allocationPercentage', parseInt(e.target.value))}
                  className={`w-20 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none ${
                    errors.allocationPercentage ? 'border-red-500' : 'border-gray-200'
                  }`}
                />
                <span className="text-gray-600 font-medium">%</span>
              </div>
              {errors.allocationPercentage && (
                <p className="mt-1 text-sm text-red-600">{errors.allocationPercentage}</p>
              )}
              <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-indigo-600 h-2 rounded-full transition-all"
                  style={{ width: `${formData.allocationPercentage}%` }}
                />
              </div>
            </div>

            {/* Role */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Role in Project</label>
              <input
                type="text"
                value={formData.role}
                onChange={(e) => handleChange('role', e.target.value)}
                placeholder="e.g., Senior Developer, Tech Lead"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
              />
            </div>

            {/* Responsibilities */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Responsibilities</label>
              <textarea
                value={formData.responsibilities}
                onChange={(e) => handleChange('responsibilities', e.target.value)}
                placeholder="Describe the key responsibilities..."
                rows="4"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none"
              />
            </div>

            {/* Remarks */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Remarks</label>
              <textarea
                value={formData.remarks}
                onChange={(e) => handleChange('remarks', e.target.value)}
                placeholder="Additional notes or comments..."
                rows="2"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t bg-gray-50 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              disabled={saving || loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || loading}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : loading ? 'Loading...' : allocation?.id ? 'Save Changes' : 'Create Allocation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AllocationFormModal;
