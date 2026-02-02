import React from 'react';
import { X } from 'lucide-react';

/**
 * ModalHeader - Reusable modal header with close button
 *
 * Props:
 * - title (string): Modal title
 * - icon (ReactComponent): Optional icon component
 * - onClose (function): Callback for close button
 */
const ModalHeader = ({ title, icon: Icon, onClose }) => {
  return (
    <div className="px-6 py-4 border-b flex items-center justify-between">
      <div className="flex items-center gap-2">
        {Icon && <Icon className="w-5 h-5 text-amber-500" />}
        <h3 className="text-lg font-semibold">{title}</h3>
      </div>
      <button
        onClick={onClose}
        className="text-gray-400 hover:text-gray-600"
      >
        <X className="w-5 h-5" />
      </button>
    </div>
  );
};

export default ModalHeader;
