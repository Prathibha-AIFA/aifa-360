import React from 'react';
import { Eye, Edit2, Trash2 } from 'lucide-react';

/**
 * TableActionButtons - Reusable view/edit/delete action buttons
 *
 * Props:
 * - onView (function): Callback for view button (optional)
 * - onEdit (function): Callback for edit button
 * - onDelete (function): Callback for delete button
 */
const TableActionButtons = ({ onView, onEdit, onDelete }) => {
  return (
    <div className="flex items-center gap-2">
      {onView && (
        <button
          onClick={onView}
          className="p-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded"
          title="View details"
        >
          <Eye className="w-4 h-4" />
        </button>
      )}
      <button
        onClick={onEdit}
        className="p-1.5 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded"
        title="Edit"
      >
        <Edit2 className="w-4 h-4" />
      </button>
      <button
        onClick={onDelete}
        className="p-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded"
        title="Delete"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
};

export default TableActionButtons;
