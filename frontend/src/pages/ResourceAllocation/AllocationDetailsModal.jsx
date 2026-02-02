import React from 'react';
import { X, Calendar, User, Briefcase, Clock, FileText, Edit, Trash2 } from 'lucide-react';

const AllocationDetailsModal = ({ allocation, onClose, onEdit, onDelete }) => {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getAllocationStatus = () => {
    const today = new Date();
    const startDate = new Date(allocation.allocationStartDate);
    const endDate = new Date(allocation.allocationEndDate);

    if (endDate < today) {
      return { label: 'Completed', className: 'bg-gray-100 text-gray-600', icon: '✓' };
    } else if (startDate > today) {
      return { label: 'Upcoming', className: 'bg-blue-100 text-blue-700', icon: '→' };
    } else {
      return { label: 'Active', className: 'bg-green-100 text-green-700', icon: '●' };
    }
  };

  const status = getAllocationStatus();

  const calculateDuration = () => {
    const start = new Date(allocation.allocationStartDate);
    const end = new Date(allocation.allocationEndDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const months = Math.floor(diffDays / 30);
    const days = diffDays % 30;

    if (months > 0) {
      return `${months} month${months > 1 ? 's' : ''}${days > 0 ? ` ${days} day${days > 1 ? 's' : ''}` : ''}`;
    }
    return `${diffDays} day${diffDays > 1 ? 's' : ''}`;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b flex items-center justify-between bg-gradient-to-r from-indigo-50 to-blue-50">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Allocation Details</h3>
            <p className="text-sm text-gray-600">View allocation information</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Status Badge */}
          <div className="flex items-center justify-between">
            <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${status.className} flex items-center gap-2`}>
              <span>{status.icon}</span>
              {status.label}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onClose();
                  onEdit(allocation);
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              >
                <Edit className="w-4 h-4" />
                Edit
              </button>
              <button
                onClick={() => {
                  if (confirm('Are you sure you want to delete this allocation?')) {
                    onDelete(allocation.id);
                    onClose();
                  }
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </div>

          {/* Employee Information */}
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <User className="w-5 h-5 text-indigo-600" />
              <h4 className="font-semibold text-gray-900">Employee</h4>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Name:</span>
                <span className="font-medium text-gray-900">
                  {allocation.employee?.firstName} {allocation.employee?.lastName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Employee ID:</span>
                <span className="font-medium text-gray-900">{allocation.employee?.employeeId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Department:</span>
                <span className="font-medium text-gray-900">{allocation.employee?.department || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Current Role:</span>
                <span className="font-medium text-gray-900">{allocation.employee?.role || 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* Project Information */}
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <Briefcase className="w-5 h-5 text-indigo-600" />
              <h4 className="font-semibold text-gray-900">Project</h4>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Project Name:</span>
                <span className="font-medium text-gray-900">{allocation.project?.projectName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Client:</span>
                <span className="font-medium text-gray-900">{allocation.project?.clientName || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Project Type:</span>
                <span className="font-medium text-gray-900">{allocation.project?.projectType || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Project Status:</span>
                <span className="font-medium text-gray-900">{allocation.project?.status || 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* Allocation Details */}
          <div className="bg-indigo-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="w-5 h-5 text-indigo-600" />
              <h4 className="font-semibold text-gray-900">Allocation Details</h4>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Role in Project:</span>
                <span className="font-medium text-gray-900">{allocation.role || 'Not specified'}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-600">Start Date:</span>
                <span className="font-medium text-gray-900">{formatDate(allocation.allocationStartDate)}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-600">End Date:</span>
                <span className="font-medium text-gray-900">{formatDate(allocation.allocationEndDate)}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-600">Duration:</span>
                <span className="font-medium text-gray-900">{calculateDuration()}</span>
              </div>

              <div className="pt-3 border-t border-indigo-200">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600">Allocation Percentage:</span>
                  <span className="text-xl font-bold text-indigo-600">{allocation.allocationPercentage}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-indigo-600 h-3 rounded-full transition-all"
                    style={{ width: `${allocation.allocationPercentage}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Responsibilities */}
          {allocation.responsibilities && (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="w-5 h-5 text-indigo-600" />
                <h4 className="font-semibold text-gray-900">Responsibilities</h4>
              </div>
              <p className="text-gray-700 whitespace-pre-wrap">{allocation.responsibilities}</p>
            </div>
          )}

          {/* Remarks */}
          {allocation.remarks && (
            <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-5 h-5 text-yellow-600" />
                <h4 className="font-semibold text-yellow-800">Remarks</h4>
              </div>
              <p className="text-yellow-700 text-sm">{allocation.remarks}</p>
            </div>
          )}

          {/* Metadata */}
          <div className="text-xs text-gray-500 space-y-1 pt-4 border-t">
            <div className="flex justify-between">
              <span>Created:</span>
              <span>{new Date(allocation.createdAt).toLocaleString()}</span>
            </div>
            {allocation.updatedAt && allocation.updatedAt !== allocation.createdAt && (
              <div className="flex justify-between">
                <span>Last Updated:</span>
                <span>{new Date(allocation.updatedAt).toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Status:</span>
              <span>{allocation.isActive ? 'Active' : 'Inactive'}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t bg-gray-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default AllocationDetailsModal;
