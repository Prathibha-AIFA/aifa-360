import React from 'react';

/**
 * ErrorDisplay - Display error message with retry button
 *
 * Props:
 * - error (string): Error message to display
 * - onRetry (function): Callback for retry button
 */
const ErrorDisplay = ({ error, onRetry }) => {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <p className="text-red-600 mb-4">{error}</p>
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
        >
          Retry
        </button>
      </div>
    </div>
  );
};

export default ErrorDisplay;
