import React from 'react';
import { Users, CheckCircle, UserPlus, Calendar, Briefcase } from 'lucide-react';

const AllocatedResourcesSummary = ({ workflow }) => {
  if (!workflow) return null;

  // Parse workflow context
  const context = workflow.contextData ? JSON.parse(workflow.contextData) : {};
  const allocatedResources = context.allocatedResources || [];
  const externalCount = context.resource?.unfilledCount || 0;
  const totalAllocated = allocatedResources.length;
  const totalRequired = totalAllocated + externalCount;

  if (totalAllocated === 0 && externalCount === 0) {
    return null; // Don't show if no allocations
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Resource Allocation Summary
              </h3>
              <p className="text-sm text-gray-500">
                Overview of resources allocated to this project
              </p>
            </div>
          </div>
          <div className="text-sm">
            <span className="font-semibold text-gray-900">{totalRequired}</span>
            <span className="text-gray-500 ml-1">Total Resources</span>
          </div>
        </div>
      </div>

      <div className="p-6">
        {/* Statistics */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <span className="text-sm font-medium text-green-900">Internal</span>
            </div>
            <p className="text-2xl font-bold text-green-700">{totalAllocated}</p>
            <p className="text-xs text-green-600 mt-1">From Bench</p>
          </div>

          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <UserPlus className="w-5 h-5 text-orange-600" />
              <span className="text-sm font-medium text-orange-900">External</span>
            </div>
            <p className="text-2xl font-bold text-orange-700">{externalCount}</p>
            <p className="text-xs text-orange-600 mt-1">To Be Hired</p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-5 h-5 text-blue-600" />
              <span className="text-sm font-medium text-blue-900">Total</span>
            </div>
            <p className="text-2xl font-bold text-blue-700">{totalRequired}</p>
            <p className="text-xs text-blue-600 mt-1">Resources</p>
          </div>
        </div>

        {/* Internal Allocations Detail */}
        {totalAllocated > 0 && (
          <div className="mb-4">
            <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-600" />
              Internal Resources Allocated
            </h4>
            <div className="space-y-2">
              {allocatedResources.map((resource, index) => (
                <div
                  key={index}
                  className="bg-gray-50 border border-gray-200 rounded-lg p-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h5 className="font-medium text-gray-900">
                          {resource.employeeName || 'Unknown'}
                        </h5>
                        {resource.allocationPercentage && resource.allocationPercentage < 100 && (
                          <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 text-xs rounded-full">
                            {resource.allocationPercentage}% allocated
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {resource.employeeEmail}
                      </p>
                      <div className="grid grid-cols-3 gap-3 mt-2 text-xs">
                        <div className="flex items-center gap-1 text-gray-600">
                          <Briefcase className="w-3 h-3" />
                          <span>{resource.role || resource.designation || 'N/A'}</span>
                        </div>
                        {resource.startDate && (
                          <div className="flex items-center gap-1 text-gray-600">
                            <Calendar className="w-3 h-3" />
                            <span>
                              {new Date(resource.startDate).toLocaleDateString()} -
                              {resource.endDate ? new Date(resource.endDate).toLocaleDateString() : 'Ongoing'}
                            </span>
                          </div>
                        )}
                      </div>
                      {resource.skills && resource.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {resource.skills.slice(0, 5).map((skill, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full"
                            >
                              {skill}
                            </span>
                          ))}
                          {resource.skills.length > 5 && (
                            <span className="text-xs text-gray-500 py-0.5">
                              +{resource.skills.length - 5} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* External Hiring Info */}
        {externalCount > 0 && (
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <UserPlus className="w-5 h-5 text-orange-600" />
              <h4 className="text-sm font-semibold text-orange-900">
                External Hiring Required
              </h4>
            </div>
            <p className="text-sm text-orange-700">
              {externalCount} position{externalCount !== 1 ? 's' : ''} to be filled through external hiring process.
            </p>
            {workflow.currentState === 'HIRING_REQUIRED' && (
              <p className="text-xs text-orange-600 mt-2">
                ⏳ Waiting for HR Head approval to proceed with hiring
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AllocatedResourcesSummary;
