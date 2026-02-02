import React from 'react';

const WorkflowStatusBadge = ({ state }) => {
  const getStateColor = (state) => {
    if (!state) return 'bg-gray-100 text-gray-800';

    // Completed states
    if (state === 'COMPLETED' || state === 'INTAKE_COMPLETED') {
      return 'bg-green-100 text-green-800';
    }

    // Rejected/Cancelled states
    if (state === 'REJECTED' || state === 'INTAKE_CANCELLED') {
      return 'bg-red-100 text-red-800';
    }

    // On hold states
    if (state === 'INTAKE_ON_HOLD') {
      return 'bg-yellow-100 text-yellow-800';
    }

    // Draft states
    if (state === 'DRAFT' || state === 'INTAKE_DRAFT') {
      return 'bg-gray-100 text-gray-700';
    }

    // Review/Approval states
    if (state.includes('REVIEW') || state.includes('APPROVAL')) {
      return 'bg-blue-100 text-blue-800';
    }

    // Clarification states
    if (state.includes('CLARIFICATION')) {
      return 'bg-orange-100 text-orange-800';
    }

    // Active processing states
    return 'bg-purple-100 text-purple-800';
  };

  const formatStateName = (state) => {
    if (!state) return 'Unknown';
    return state
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStateColor(state)}`}>
      {formatStateName(state)}
    </span>
  );
};

export default WorkflowStatusBadge;
