import React, { useState, useEffect } from 'react';
import { Play, MessageSquare } from 'lucide-react';
import { authFetch } from '@/utils/authFetch';

const WorkflowActions = ({ workflowId, userRole, onActionExecuted }) => {
  const [availableActions, setAvailableActions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [showComments, setShowComments] = useState(null);
  const [comments, setComments] = useState('');
  const [contextData, setContextData] = useState({});
  const [currentWorkflowState, setCurrentWorkflowState] = useState(null);
  const [workflowContext, setWorkflowContext] = useState({});

  useEffect(() => {
    fetchAvailableActions();
    fetchWorkflowDetails();
  }, [workflowId, userRole]);

  const fetchAvailableActions = async () => {
    if (!workflowId || !userRole) return;

    setLoading(true);
    try {
      const response = await authFetch(
        `/api/workflow/${workflowId}/available-actions?role=${userRole}&_t=${Date.now()}`
      );
      const data = await response.json();
      setAvailableActions(data);
    } catch (error) {
      console.error('Error fetching available actions:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkflowDetails = async () => {
    if (!workflowId) return;

    try {
      const response = await authFetch(`/api/workflow/${workflowId}`);
      const workflow = await response.json();
      setCurrentWorkflowState(workflow.currentState);
      const context = workflow.contextData ? JSON.parse(workflow.contextData) : {};
      setWorkflowContext(context);

      // Pre-populate context data from workflow
      setContextData({
        intake: context.intake || {},
        resource: context.resource || {},
      });
    } catch (error) {
      console.error('Error fetching workflow details:', error);
    }
  };

  // Determine which fields should be shown based on current state and action
  const getRequiredFields = (state, action) => {
    const fields = {
      showBudget: false,
      showResources: false,
      budgetRequired: false,
      resourcesRequired: false,
    };

    // Budget is needed at DRAFT (SUBMIT) and DELIVERY_REVIEW (APPROVE)
    if ((state === 'DRAFT' && action === 'SUBMIT') ||
        (state === 'DELIVERY_REVIEW' && action === 'APPROVE')) {
      fields.showBudget = true;
      fields.budgetRequired = true;
    }

    // Resources Required is needed at INTERNAL_ALLOCATION (PROCEED_TO_HIRING)
    // After attempting internal allocation, user specifies external hiring needs
    if (state === 'INTERNAL_ALLOCATION' && action === 'PROCEED_TO_HIRING') {
      fields.showResources = true;
      fields.resourcesRequired = true;
    }

    return fields;
  };

  // Validate required fields before executing action
  const validateRequiredFields = (action) => {
    const fields = getRequiredFields(currentWorkflowState, action.action);
    const errors = [];

    if (fields.budgetRequired) {
      const budget = contextData?.intake?.budget;
      if (!budget || budget <= 0) {
        errors.push('Budget is required and must be greater than 0');
      }
    }

    if (fields.resourcesRequired) {
      const unfilledCount = contextData?.resource?.unfilledCount;
      if (unfilledCount === undefined || unfilledCount === null) {
        errors.push('Resources Required field is mandatory. Enter 0 for no external hiring, or a number > 0 for external hiring');
      }
    }

    return errors;
  };

  const executeAction = async (action) => {
    // Validate required fields
    const validationErrors = validateRequiredFields(action);
    if (validationErrors.length > 0) {
      alert('Please fix the following errors:\n\n' + validationErrors.join('\n'));
      return;
    }

    setExecuting(true);
    try {
      let enrichedContext = { ...contextData };

      // For APPROVE action in resource workflow, calculate bench resource count
      if (action.action === 'APPROVE') {
        try {
          // Get workflow instance to access context
          const workflowResponse = await authFetch(`/api/workflow/${workflowId}`);
          if (workflowResponse.ok) {
            const workflow = await workflowResponse.json();
            const context = workflow.contextData ? JSON.parse(workflow.contextData) : {};

            // Calculate bench count if we have the required intake data
            if (context.role || context.requiredSkills) {
              const benchParams = new URLSearchParams();
              if (context.role) benchParams.append('role', context.role);
              if (context.requiredSkills) benchParams.append('skills', context.requiredSkills.join(','));
              if (context.startDate) benchParams.append('startDate', context.startDate);

              // Calculate endDate from startDate and duration if not provided
              let endDate = context.endDate;
              if (!endDate && context.startDate && context.duration) {
                const start = new Date(context.startDate);
                // Parse duration (e.g., "6 months", "1 year")
                const durationMatch = context.duration.match(/(\d+)\s*(month|year|day)/i);
                if (durationMatch) {
                  const value = parseInt(durationMatch[1]);
                  const unit = durationMatch[2].toLowerCase();
                  if (unit.startsWith('month')) {
                    start.setMonth(start.getMonth() + value);
                  } else if (unit.startsWith('year')) {
                    start.setFullYear(start.getFullYear() + value);
                  } else if (unit.startsWith('day')) {
                    start.setDate(start.getDate() + value);
                  }
                  endDate = start.toISOString().split('T')[0];
                }
              }

              if (endDate) benchParams.append('endDate', endDate);
              if (context.primaryTechnology) benchParams.append('primaryTechnology', context.primaryTechnology);

              const benchResponse = await authFetch(`/api/resource-allocations/bench/count?${benchParams.toString()}`);
              if (benchResponse.ok) {
                const { count } = await benchResponse.json();
                enrichedContext = {
                  ...enrichedContext,
                  resource: {
                    ...enrichedContext.resource,
                    benchCount: count,
                  },
                  intake: {
                    ...enrichedContext.intake,
                    ...context,
                  }
                };
              }
            }
          }
        } catch (err) {
          console.error('Error calculating bench count:', err);
          // Continue with action even if bench count calculation fails
        }
      }

      const response = await authFetch(`/api/workflow/${workflowId}/transition`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: action.action,
          performedBy: userRole, // In a real app, this would be the actual user ID
          performedByRole: userRole,
          context: enrichedContext,
          comments: comments || undefined,
        }),
      });

      const result = await response.json();

      if (result.success) {
        setComments('');
        setShowComments(null);
        // Refresh workflow details and available actions
        await fetchWorkflowDetails();
        await fetchAvailableActions();
        // Notify parent to refresh its data
        onActionExecuted?.();
      } else {
        alert(`Action failed: ${result.error}`);
      }
    } catch (error) {
      console.error('Error executing action:', error);
      alert('Failed to execute action');
    } finally {
      setExecuting(false);
    }
  };

  const handleActionClick = (action) => {
    // For actions that might need comments or context, show comment box
    if (action.action.includes('CLARIFICATION') || action.action.includes('REJECT')) {
      setShowComments(action.action);
    } else {
      executeAction(action);
    }
  };

  const handleConfirmWithComments = (action) => {
    executeAction(action);
  };

  const formatActionName = (action) => {
    return action
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const getActionColor = (action) => {
    if (action.includes('APPROVE') || action.includes('ACCEPT') || action.includes('COMPLETE')) {
      return 'bg-green-600 hover:bg-green-700';
    }
    if (action.includes('REJECT') || action.includes('CANCEL') || action.includes('DECLINE')) {
      return 'bg-red-600 hover:bg-red-700';
    }
    if (action.includes('CLARIFICATION')) {
      return 'bg-orange-600 hover:bg-orange-700';
    }
    return 'bg-blue-600 hover:bg-blue-700';
  };

  if (loading) {
    return <div className="text-sm text-gray-500">Loading available actions...</div>;
  }

  if (availableActions.length === 0) {
    return (
      <div className="text-sm text-gray-500">
        No actions available for your role ({userRole})
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {availableActions.map((action) => (
          <div key={action.action}>
            <button
              onClick={() => handleActionClick(action)}
              disabled={executing}
              className={`flex items-center gap-2 px-4 py-2 text-white rounded-lg text-sm font-medium transition-colors ${getActionColor(action.action)} ${executing ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <Play className="w-4 h-4" />
              {formatActionName(action.action)}
            </button>

            {showComments === action.action && (
              <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Add Comments (Optional)
                </label>
                <textarea
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Enter any comments or notes..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  rows="3"
                />
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => handleConfirmWithComments(action)}
                    disabled={executing}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => {
                      setShowComments(null);
                      setComments('');
                    }}
                    disabled={executing}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Context data inputs for budget/resource requirements - Stage-aware */}
      {availableActions.length > 0 && (() => {
        const action = availableActions[0]; // Get the primary action
        const fields = getRequiredFields(currentWorkflowState, action.action);
        const showAnyField = fields.showBudget || fields.showResources;

        if (!showAnyField) return null;

        return (
          <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm font-medium text-blue-900 mb-2">
              Required Information for {currentWorkflowState}
            </p>
            <div className={`grid ${fields.showBudget && fields.showResources ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
              {fields.showBudget && (
                <div>
                  <label className="block text-xs text-blue-700 mb-1">
                    Budget Amount {fields.budgetRequired && <span className="text-red-600">*</span>}
                  </label>
                  <input
                    type="number"
                    placeholder="Enter budget (e.g., 1500000)"
                    value={contextData?.intake?.budget || ''}
                    className="w-full px-2 py-1 border border-blue-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
                    onChange={(e) => setContextData({
                      ...contextData,
                      intake: { ...contextData.intake, budget: parseFloat(e.target.value) || 0 }
                    })}
                  />
                  <p className="text-xs text-gray-600 mt-1">
                    Budget &gt; 1,000,000 requires Finance Head approval
                  </p>
                </div>
              )}
              {fields.showResources && (
                <div>
                  <label className="block text-xs text-blue-700 mb-1">
                    Resources Required for External Hiring {fields.resourcesRequired && <span className="text-red-600">*</span>}
                  </label>
                  <input
                    type="number"
                    placeholder="Enter number (0 for no external hiring)"
                    value={contextData?.resource?.unfilledCount ?? ''}
                    className="w-full px-2 py-1 border border-blue-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
                    onChange={(e) => {
                      const value = e.target.value === '' ? null : parseInt(e.target.value);
                      setContextData({
                        ...contextData,
                        resource: { ...contextData.resource, unfilledCount: value }
                      });
                    }}
                  />
                  <p className="text-xs text-gray-600 mt-1">
                    Enter 0 if no external hiring needed. &gt; 0 requires HR Head approval
                  </p>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default WorkflowActions;
