import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, GitBranch, History, Play, RefreshCw, Users, AlertCircle } from 'lucide-react';
import { projectsApi } from '@/utils/projectsApi';
import WorkflowStatusBadge from '@/components/workflow/WorkflowStatusBadge';
import { authFetch } from '@/utils/authFetch';
import WorkflowTimeline from '@/components/workflow/WorkflowTimeline';
import WorkflowActions from '@/components/workflow/WorkflowActions';
import ResourceIntake from '@/components/workflow/ResourceIntake';
import ProjectLevelInternalAllocation from '@/components/workflow/ProjectLevelInternalAllocation';
import AllocatedResourcesSummary from '@/components/workflow/AllocatedResourcesSummary';

const ProjectWorkflowManagement = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [workflow, setWorkflow] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUserRole, setCurrentUserRole] = useState('BUSINESS_OWNER');
  const [activeTab, setActiveTab] = useState('actions');

  useEffect(() => {
    loadProjectAndWorkflow();
  }, [id]);

  const loadProjectAndWorkflow = async () => {
    if (!id) return;

    setLoading(true);
    try {
      // Fetch project details
      const projectData = await projectsApi.getById(id);
      setProject(projectData);

      // Fetch workflow data
      await fetchWorkflowData();
    } catch (error) {
      console.error('Error loading project and workflow:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkflowData = async () => {
    if (!id) return;

    try {
      // Fetch workflow instances for this project
      const workflowResponse = await authFetch(`/api/workflow/project/${id}?_t=${Date.now()}`);
      const workflows = await workflowResponse.json();

      if (workflows && workflows.length > 0) {
        const currentWorkflow = workflows[0];
        setWorkflow(currentWorkflow);

        // Fetch history
        const historyResponse = await authFetch(
          `/api/workflow/${currentWorkflow.id}/history?_t=${Date.now()}`
        );
        const historyData = await historyResponse.json();
        setHistory(historyData);
      } else {
        setWorkflow(null);
        setHistory([]);
      }
    } catch (error) {
      console.error('Error fetching workflow data:', error);
    }
  };

  const createWorkflow = async () => {
    try {
      const response = await authFetch('/api/workflow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          workflowType: 'project-intake',
          projectId: id,
          initiatedBy: currentUserRole,
          initialContext: {},
        }),
      });

      if (response.ok) {
        fetchWorkflowData();
      } else {
        alert('Failed to create workflow');
      }
    } catch (error) {
      console.error('Error creating workflow:', error);
      alert('Failed to create workflow');
    }
  };

  const canShowResourceIntake = () => {
    // Resource intake is available when project workflow is in certain states
    if (!workflow) return false;

    const allowedStates = [
      'APPROVED',
      'IN_PROGRESS',
      'INTERNAL_ALLOCATION',
      'RESOURCE_ALLOCATION',
      'COMPLETED'
    ];

    return allowedStates.includes(workflow.currentState);
  };

  const handleCompleteAllocation = async (allocatedResources) => {
    try {
      const response = await authFetch(`/api/workflow/${workflow.id}/transition`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'COMPLETE_ALLOCATION',
          performedBy: currentUserRole,
          performedByRole: currentUserRole,
          context: {
            allocatedResources: allocatedResources,
            resource: {
              allocatedCount: allocatedResources.length,
              unfilledCount: 0,
            }
          },
          comments: `Allocated ${allocatedResources.length} internal resource(s) to the project`,
        }),
      });

      const result = await response.json();

      // Check if response is an error (400, 500, etc.)
      if (!response.ok) {
        // Handle detailed error response
        if (result.errors && Array.isArray(result.errors)) {
          const errorList = result.errors.join('\n\n');
          alert(`Allocation Failed!\n\n${result.message}\n\nDetails:\n${errorList}`);
        } else {
          alert(`Allocation failed: ${result.message || result.error || 'Unknown error'}`);
        }
        return;
      }

      if (result.success) {
        alert('Internal allocation completed successfully!');
        fetchWorkflowData();
      } else {
        alert(`Allocation failed: ${result.error}`);
      }
    } catch (error) {
      console.error('Error completing allocation:', error);
      alert('Failed to complete allocation');
    }
  };

  const handleProceedToHiring = async (allocatedResources) => {
    try {
      // First save any allocated resources
      let contextData = {
        allocatedResources: allocatedResources,
        resource: {
          allocatedCount: allocatedResources.length,
        }
      };

      // Prompt for external hiring count
      const externalCount = prompt(`You have allocated ${allocatedResources.length} resource(s) internally.\n\nHow many additional resources are needed for external hiring?`, '0');

      if (externalCount === null) {
        return; // User cancelled
      }

      const unfilledCount = parseInt(externalCount);
      if (isNaN(unfilledCount) || unfilledCount < 0) {
        alert('Please enter a valid number');
        return;
      }

      contextData.resource.unfilledCount = unfilledCount;

      const response = await authFetch(`/api/workflow/${workflow.id}/transition`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'PROCEED_TO_HIRING',
          performedBy: currentUserRole,
          performedByRole: currentUserRole,
          context: contextData,
          comments: `Proceeding to hire ${unfilledCount} external resource(s). ${allocatedResources.length} internal resource(s) already allocated.`,
        }),
      });

      const result = await response.json();

      // Check if response is an error (400, 500, etc.)
      if (!response.ok) {
        // Handle detailed error response
        if (result.errors && Array.isArray(result.errors)) {
          const errorList = result.errors.join('\n\n');
          alert(`Allocation Failed!\n\n${result.message}\n\nDetails:\n${errorList}`);
        } else {
          alert(`Failed to proceed: ${result.message || result.error || 'Unknown error'}`);
        }
        return;
      }

      if (result.success) {
        alert('Proceeding to external hiring workflow!');
        fetchWorkflowData();
      } else {
        alert(`Failed to proceed: ${result.error}`);
      }
    } catch (error) {
      console.error('Error proceeding to hiring:', error);
      alert('Failed to proceed to hiring');
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <button
            onClick={() => navigate('/projects')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft size={20} />
            <span className="text-sm font-medium">Back to Projects</span>
          </button>
          <div className="flex items-center justify-between">
            <div>
              <div className="h-7 w-52 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
              <div className="h-4 w-40 bg-gray-200 dark:bg-gray-700 rounded mt-2 animate-pulse" />
            </div>
            <div className="h-9 w-36 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse" />
          </div>
        </div>
        {/* Role Selector Skeleton */}
        <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg animate-pulse">
          <div className="flex items-center gap-4">
            <div className="h-4 w-64 bg-yellow-200 rounded" />
            <div className="h-9 w-48 bg-yellow-200 rounded-lg" />
          </div>
        </div>
        {/* Workflow Panel Skeleton */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6 animate-pulse">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-5 w-5 bg-gray-200 dark:bg-gray-700 rounded" />
                <div>
                  <div className="h-5 w-48 bg-gray-200 dark:bg-gray-700 rounded mb-1" />
                  <div className="h-3 w-32 bg-gray-200 dark:bg-gray-700 rounded" />
                </div>
              </div>
              <div className="h-6 w-24 bg-gray-200 dark:bg-gray-700 rounded-full" />
            </div>
          </div>
          <div className="p-6">
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-10 w-full bg-gray-200 dark:bg-gray-700 rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/projects')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft size={20} />
          <span className="text-sm font-medium">Back to Projects</span>
        </button>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Workflow Management</h1>
            <p className="text-sm text-gray-500 mt-1">
              {project?.projectTitle || 'Loading...'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(`/projects/${id}/view`)}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              View Project Details
            </button>
          </div>
        </div>
      </div>

      {/* Role Selector */}
      <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="flex items-center gap-4">
          <p className="text-sm font-medium text-yellow-800">
            ⚠️ Testing Mode: Select your role (SSO not implemented)
          </p>
          <select
            value={currentUserRole}
            onChange={(e) => setCurrentUserRole(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
          >
            <option value="BUSINESS_OWNER">Business Owner</option>
            <option value="GLOBAL_DELIVERY_HEAD">Global Delivery Head</option>
            <option value="FINANCE_HEAD">Finance Head</option>
            <option value="HR_HEAD">HR Head</option>
            <option value="PROJECT_MANAGER">Project Manager</option>
            <option value="RESOURCE_MANAGER">Resource Manager</option>
            <option value="TALENT_ACQUISITION">Talent Acquisition</option>
            <option value="HIRING_MANAGER">Hiring Manager</option>
          </select>
        </div>
      </div>

      {/* Project Intake Workflow Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
        {!workflow ? (
          <div className="p-6">
            <div className="text-center">
              <GitBranch className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No Workflow Started
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                Start a project intake workflow to track approvals and progress
              </p>
              <button
                onClick={createWorkflow}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                <Play className="w-4 h-4" />
                Start Workflow
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Workflow Header */}
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <GitBranch className="w-5 h-5 text-blue-600" />
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      Project Intake Workflow
                    </h3>
                    <p className="text-sm text-gray-500">
                      Current Assignee: {workflow.currentAssignee || 'System'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <WorkflowStatusBadge state={workflow.currentState} />
                  <button
                    onClick={fetchWorkflowData}
                    className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                    title="Refresh"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Metadata */}
              <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                <span>Created: {new Date(workflow.createdAt).toLocaleDateString()}</span>
                {workflow.completedAt && (
                  <span>Completed: {new Date(workflow.completedAt).toLocaleDateString()}</span>
                )}
                {workflow.initiatedBy && (
                  <span>Initiated by: {workflow.initiatedBy}</span>
                )}
              </div>
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-200">
              <div className="flex">
                <button
                  onClick={() => setActiveTab('actions')}
                  className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === 'actions'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Play className="w-4 h-4" />
                    Actions
                  </div>
                </button>
                <button
                  onClick={() => setActiveTab('history')}
                  className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === 'history'
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4" />
                    History ({history.length})
                  </div>
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              {activeTab === 'actions' ? (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-3">
                    Available Actions for {currentUserRole}
                  </h4>
                  <WorkflowActions
                    workflowId={workflow.id}
                    userRole={currentUserRole}
                    onActionExecuted={fetchWorkflowData}
                  />
                </div>
              ) : (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-4">
                    Workflow History
                  </h4>
                  <WorkflowTimeline
                    history={history}
                    currentState={workflow.currentState}
                  />
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Allocated Resources Summary - Shows after resources have been allocated */}
      <AllocatedResourcesSummary workflow={workflow} />

      {/* Project-Level Internal Allocation Section - Shows ONLY in INTERNAL_ALLOCATION state */}
      {workflow?.currentState === 'INTERNAL_ALLOCATION' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-green-600" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Step 1: Internal Resource Allocation
                </h3>
                <p className="text-sm text-gray-500">
                  Allocate available bench resources to this project before proceeding to external hiring
                </p>
              </div>
            </div>
          </div>

          <div className="p-6">
            <ProjectLevelInternalAllocation
              projectId={id}
              onComplete={handleCompleteAllocation}
              onProceedToHiring={handleProceedToHiring}
            />
          </div>
        </div>
      )}

      {/* Resource Intake Section - Shows for other states */}
      {workflow?.currentState !== 'INTERNAL_ALLOCATION' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-blue-600" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Resource Intake & Allocation
                </h3>
                <p className="text-sm text-gray-500">
                  Manage resource requests and staffing for this project
                </p>
              </div>
            </div>
          </div>

          <div className="p-6">
            {!canShowResourceIntake() ? (
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 text-amber-400 mx-auto mb-3" />
                <h4 className="text-lg font-medium text-gray-900 mb-2">
                  Resource Intake Not Available Yet
                </h4>
                <p className="text-sm text-gray-500 mb-4">
                  Resource intake requests can only be created after the project workflow is approved.
                </p>
                <p className="text-xs text-gray-400">
                  Current workflow status: <WorkflowStatusBadge state={workflow?.currentState || 'NOT_STARTED'} />
                </p>
              </div>
            ) : (
              <ResourceIntake
                projectId={id}
                userRole={currentUserRole}
                onWorkflowUpdate={fetchWorkflowData}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectWorkflowManagement;
