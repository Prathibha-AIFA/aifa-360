import React from 'react';
import { CheckCircle, Clock, XCircle, Circle } from 'lucide-react';

const WorkflowStatusIcon = ({ status, onClick, className = '' }) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'COMPLETED':
        return {
          icon: CheckCircle,
          color: 'text-green-600',
          bgColor: 'bg-green-50',
          label: 'Completed',
          tooltip: 'Initiation Completed'
        };
      case 'IN_PROGRESS':
        return {
          icon: Clock,
          color: 'text-blue-600',
          bgColor: 'bg-blue-50',
          label: 'In Progress',
          tooltip: 'Initiation In Progress'
        };
      case 'ACTION_REQUIRED':
        return {
          icon: Clock,
          color: 'text-orange-600',
          bgColor: 'bg-orange-50',
          label: 'Action Required',
          tooltip: 'Action Required'
        };
      case 'REJECTED':
        return {
          icon: XCircle,
          color: 'text-red-600',
          bgColor: 'bg-red-50',
          label: 'Rejected',
          tooltip: 'Initiation Rejected'
        };
      case 'NOT_STARTED':
      default:
        return {
          icon: Circle,
          color: 'text-gray-400',
          bgColor: 'bg-gray-50',
          label: 'Not Started',
          tooltip: 'Click to Start Initiation'
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity ${className}`}
      title={config.tooltip}
    >
      <div className={`p-1 rounded-full ${config.bgColor}`}>
        <Icon className={`w-5 h-5 ${config.color}`} />
      </div>
      <span className={`text-sm font-medium ${config.color}`}>
        {config.label}
      </span>
    </div>
  );
};

export default WorkflowStatusIcon;
