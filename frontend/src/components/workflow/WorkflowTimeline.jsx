import React from 'react';
import { CheckCircle, Clock, XCircle, Circle } from 'lucide-react';

const WorkflowTimeline = ({ history, currentState }) => {
  const getIcon = (transition) => {
    if (!transition.success) {
      return <XCircle className="w-5 h-5 text-red-500" />;
    }

    if (transition.toState === currentState) {
      return <Clock className="w-5 h-5 text-blue-500" />;
    }

    if (transition.success) {
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    }

    return <Circle className="w-5 h-5 text-gray-400" />;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatStateName = (state) => {
    if (!state) return 'Initial';
    return state
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  if (!history || history.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No workflow history available
      </div>
    );
  }

  return (
    <div className="flow-root">
      <ul className="-mb-8">
        {history.map((transition, idx) => (
          <li key={transition.id}>
            <div className="relative pb-8">
              {idx !== history.length - 1 && (
                <span
                  className="absolute top-5 left-5 -ml-px h-full w-0.5 bg-gray-200"
                  aria-hidden="true"
                />
              )}
              <div className="relative flex items-start space-x-3">
                <div className="relative">
                  {getIcon(transition)}
                </div>
                <div className="flex-1 min-w-0">
                  <div>
                    <div className="text-sm">
                      <span className="font-medium text-gray-900">
                        {formatStateName(transition.toState)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-gray-500">
                      Action: <span className="font-medium">{transition.action}</span>
                      {transition.performedBy && (
                        <>
                          {' '}by <span className="font-medium">{transition.performedBy}</span>
                        </>
                      )}
                      {transition.performedByRole && (
                        <span className="text-xs text-gray-400">
                          {' '}({transition.performedByRole})
                        </span>
                      )}
                    </p>
                    {transition.comments && (
                      <p className="mt-1 text-sm text-gray-600 italic">
                        "{transition.comments}"
                      </p>
                    )}
                    <p className="mt-0.5 text-xs text-gray-400">
                      {formatDate(transition.createdAt)}
                    </p>
                    {!transition.success && transition.errorMessage && (
                      <p className="mt-1 text-sm text-red-600">
                        Error: {transition.errorMessage}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default WorkflowTimeline;
