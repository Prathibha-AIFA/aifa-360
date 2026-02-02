import React, { useState, useEffect } from 'react';
import { Plus, UserPlus, Users, CheckCircle, XCircle, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import ResourceIntakeForm from './ResourceIntakeForm';
import WorkflowStatusBadge from './WorkflowStatusBadge';
import WorkflowActions from './WorkflowActions';
import { authFetch } from '@/utils/authFetch';
import InternalAllocation from './InternalAllocation';

const ResourceIntake = ({ projectId, userRole, onWorkflowUpdate }) => {
  const [resourceIntakes, setResourceIntakes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewIntakeForm, setShowNewIntakeForm] = useState(false);
  const [expandedIntake, setExpandedIntake] = useState(null);
  const [showAllocationModal, setShowAllocationModal] = useState(null);

  useEffect(() => {
    fetchResourceIntakes();
  }, [projectId]);

  const fetchResourceIntakes = async () => {
    if (!projectId) return;

    setLoading(true);
    try {
      const response = await authFetch(`/api/workflow/resource-intake/project/${projectId}?_t=${Date.now()}`);
      if (response.ok) {
        const data = await response.json();
        setResourceIntakes(data);
      }
    } catch (error) {
      console.error('Error fetching resource intakes:', error);
    } finally {
      setLoading(false);
    }
  };

  const canCreateIntake = () => {
    const allowedRoles = ['PROJECT_MANAGER', 'RESOURCE_MANAGER'];
    if (Array.isArray(userRole)) {
      return userRole.some(role => allowedRoles.includes(role));
    }
    return allowedRoles.includes(userRole);
  };

  const handleIntakeCreated = () => {
    setShowNewIntakeForm(false);
    fetchResourceIntakes();
    // Notify parent to refresh main workflow status
    if (onWorkflowUpdate) {
      onWorkflowUpdate();
    }
  };

  const toggleExpanded = (intakeId) => {
    setExpandedIntake(expandedIntake === intakeId ? null : intakeId);
  };

  const handleEmployeeAllocation = async (intake, selectedEmployees) => {
    try {
      // Execute CONFIRM_ALLOCATION action with selected employees
      const response = await authFetch(`/api/workflow/${intake.id}/transition`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'CONFIRM_ALLOCATION',
          performedBy: Array.isArray(userRole) ? userRole[0] : userRole,
          performedByRole: Array.isArray(userRole) ? userRole[0] : userRole,
          context: {
            allocatedEmployees: selectedEmployees.map(emp => ({
              id: emp.id,
              name: emp.name,
              email: emp.email,
              skills: emp.skills,
            })),
          },
          comments: `Allocated ${selectedEmployees.length} employee(s) from internal bench`,
        }),
      });

      const result = await response.json();

      if (result.success) {
        setShowAllocationModal(null);
        fetchResourceIntakes();
        // Notify parent to refresh main workflow status
        if (onWorkflowUpdate) {
          onWorkflowUpdate();
        }
      } else {
        alert(`Allocation failed: ${result.error}`);
      }
    } catch (error) {
      console.error('Error allocating employees:', error);
      alert('Failed to allocate employees');
    }
  };

  const getStateIcon = (state) => {
    if (state === 'INTAKE_COMPLETED' || state === 'ALLOCATION_CONFIRMED') {
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    }
    if (state === 'INTAKE_CANCELLED' || state === 'OFFER_DECLINED') {
      return <XCircle className="w-5 h-5 text-red-500" />;
    }
    return <Clock className="w-5 h-5 text-blue-500" />;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">Loading resource intakes...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* New Intake Button */}
      {canCreateIntake() && !showNewIntakeForm && (
        <div className="flex justify-end">
          <button
            onClick={() => setShowNewIntakeForm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Resource Request
          </button>
        </div>
      )}

      {/* New Intake Form */}
      {showNewIntakeForm && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h5 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4" />
              New Resource Intake Request
            </h5>
            <button
              onClick={() => setShowNewIntakeForm(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              <XCircle className="w-5 h-5" />
            </button>
          </div>
          <ResourceIntakeForm
            projectId={projectId}
            userRole={userRole}
            onSuccess={handleIntakeCreated}
            onCancel={() => setShowNewIntakeForm(false)}
          />
        </div>
      )}

      {/* Resource Intakes List */}
      {resourceIntakes.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-200">
          <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No Resource Requests Yet
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            {canCreateIntake()
              ? 'Create a resource request to start the talent acquisition process'
              : 'No resource requests have been created for this project'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {resourceIntakes.map((intake) => (
            <div
              key={intake.id}
              className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow"
            >
              {/* Header */}
              <div
                className="px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50"
                onClick={() => toggleExpanded(intake.id)}
              >
                <div className="flex items-center gap-3 flex-1">
                  {getStateIcon(intake.currentState)}
                  <div className="flex-1">
                    <h6 className="text-sm font-semibold text-gray-900">
                      {intake.context?.role || 'Resource Request'} - {intake.context?.requiredCount || 1} Position(s)
                    </h6>
                    <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                      <span>Created: {new Date(intake.createdAt).toLocaleDateString()}</span>
                      {intake.context?.priority && (
                        <span className={`px-2 py-0.5 rounded-full font-medium ${
                          intake.context.priority === 'CRITICAL'
                            ? 'bg-red-100 text-red-700'
                            : intake.context.priority === 'HIGH'
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}>
                          {intake.context.priority}
                        </span>
                      )}
                    </div>
                  </div>
                  <WorkflowStatusBadge state={intake.currentState} />
                </div>
                {expandedIntake === intake.id ? (
                  <ChevronUp className="w-5 h-5 text-gray-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                )}
              </div>

              {/* Expanded Content */}
              {expandedIntake === intake.id && (
                <div className="px-4 py-3 border-t border-gray-200 bg-gray-50">
                  {/* Intake Details */}
                  <div className="mb-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">Role:</span>
                      <span className="ml-2 text-gray-900">{intake.context?.role || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Required Count:</span>
                      <span className="ml-2 text-gray-900">{intake.context?.requiredCount || 1}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Skills:</span>
                      <span className="ml-2 text-gray-900">{intake.context?.requiredSkills?.join(', ') || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Experience:</span>
                      <span className="ml-2 text-gray-900">{intake.context?.minExperience || 0} - {intake.context?.maxExperience || 'Any'} years</span>
                    </div>
                    {intake.context?.budgetRange && (
                      <div className="col-span-2">
                        <span className="font-medium text-gray-700">Budget Range:</span>
                        <span className="ml-2 text-gray-900">{intake.context.budgetRange}</span>
                      </div>
                    )}
                    {intake.context?.description && (
                      <div className="col-span-2">
                        <span className="font-medium text-gray-700">Description:</span>
                        <p className="mt-1 text-gray-900">{intake.context.description}</p>
                      </div>
                    )}
                  </div>

                  {/* Internal Allocation Section */}
                  {intake.currentState === 'INTERNAL_ALLOCATION' && showAllocationModal === intake.id && (
                    <div className="mt-4 pt-4 border-t border-gray-200 bg-white rounded-lg">
                      <InternalAllocation
                        requiredSkills={intake.context?.requiredSkills || []}
                        requiredCount={intake.context?.requiredCount || 1}
                        role={intake.context?.role}
                        startDate={intake.context?.startDate}
                        endDate={intake.context?.endDate}
                        allocationPercentage={intake.context?.allocationPercentage || 100}
                        primaryTechnology={intake.context?.primaryTechnology}
                        onSelect={(employees) => handleEmployeeAllocation(intake, employees)}
                        onCancel={() => setShowAllocationModal(null)}
                      />
                    </div>
                  )}

                  {/* Workflow Actions */}
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-center justify-between mb-2">
                      <h6 className="text-xs font-semibold text-gray-700 uppercase">Available Actions</h6>
                      {intake.currentState === 'INTERNAL_ALLOCATION' && showAllocationModal !== intake.id && (
                        <button
                          onClick={() => setShowAllocationModal(intake.id)}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 text-white rounded text-xs font-medium hover:bg-blue-700 transition-colors"
                        >
                          <Users className="w-3 h-3" />
                          Select from Bench
                        </button>
                      )}
                    </div>
                    <WorkflowActions
                      workflowId={intake.id}
                      userRole={userRole}
                      onActionExecuted={() => {
                        fetchResourceIntakes();
                        // Notify parent to refresh main workflow status
                        if (onWorkflowUpdate) {
                          onWorkflowUpdate();
                        }
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ResourceIntake;
