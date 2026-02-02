import React, { useState, useEffect } from 'react';
import { GitBranch, History, Play, RefreshCw, Users } from 'lucide-react';
import WorkflowStatusBadge from './WorkflowStatusBadge';
import WorkflowTimeline from './WorkflowTimeline';
import WorkflowActions from './WorkflowActions';
import { authFetch } from '@/utils/authFetch';
import ResourceIntake from './ResourceIntake';

const WorkflowPanel = ({ projectId, userRole = ['BUSINESS_OWNER','GLOBAL_DELIVERY_HEAD'] }) => {
  const [workflow, setWorkflow] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('actions');

  useEffect(() => {
    fetchWorkflowData();
  }, [projectId]);

  const fetchWorkflowData = async () => {
    if (!projectId) return;

    setLoading(true);
    try {
      // Fetch workflow instances for this project
      const workflowResponse = await authFetch(`/api/workflow/project/${projectId}?_t=${Date.now()}`);
      const workflows = await workflowResponse.json();

      if (workflows && workflows.length > 0) {
        const currentWorkflow = workflows[0]; // Get the most recent workflow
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
    } finally {
      setLoading(false);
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
          projectId: projectId,
          initiatedBy: userRole,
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <RefreshCw className="w-6 h-6 text-blue-500 animate-spin" />
        <span className="ml-2 text-gray-600">Loading workflow...</span>
      </div>
    );
  }

  if (!workflow) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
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
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header */}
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
            onClick={() => setActiveTab('resources')}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'resources'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Resources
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
              Available Actions for {userRole}
            </h4>
            <WorkflowActions
              workflowId={workflow.id}
              userRole={userRole}
              onActionExecuted={fetchWorkflowData}
            />
          </div>
        ) : activeTab === 'resources' ? (
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-4">
              Resource Intake & Allocation
            </h4>
            <ResourceIntake
              projectId={projectId}
              userRole={userRole}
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
    </div>
  );
};

export default WorkflowPanel;
