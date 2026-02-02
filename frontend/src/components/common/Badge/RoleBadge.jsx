import React from 'react';
import { X } from 'lucide-react';

/**
 * RoleBadge - Display role badge with optional remove button
 *
 * Props:
 * - roleName (string): Name of the role to display
 * - onRemove (function): Optional callback for remove button
 * - removable (boolean): Whether to show remove button (default: false)
 */
const RoleBadge = ({ roleName, onRemove, removable = false }) => {
  return (
    <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center gap-1">
      {roleName}
      {removable && onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onRemove();
          }}
          className="ml-1 hover:text-red-500 focus:outline-none"
          title="Remove role"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </span>
  );
};

export default RoleBadge;
