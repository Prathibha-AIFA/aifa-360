import React from 'react';

/**
 * ModalFooter - Reusable modal footer with action buttons
 *
 * Props:
 * - onCancel (function): Callback for cancel button
 * - onConfirm (function): Callback for confirm button
 * - confirmText (string): Confirm button text (default: 'Confirm')
 * - cancelText (string): Cancel button text (default: 'Cancel')
 * - confirmDisabled (boolean): Whether confirm button is disabled
 */
const ModalFooter = ({
  onCancel,
  onConfirm,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  confirmDisabled = false,
}) => {
  return (
    <div className="px-6 py-4 border-t bg-gray-50 flex justify-end gap-3">
      <button
        onClick={onCancel}
        className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
      >
        {cancelText}
      </button>
      <button
        onClick={onConfirm}
        disabled={confirmDisabled}
        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
      >
        {confirmText}
      </button>
    </div>
  );
};

export default ModalFooter;
