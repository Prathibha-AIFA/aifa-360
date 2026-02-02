import React from 'react';

/**
 * WarningAlert - Display amber warning alert box
 *
 * Props:
 * - message (string): Alert message
 * - icon (ReactComponent): Lucide-react icon component
 */
const WarningAlert = ({ message, icon: Icon }) => {
  return (
    <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex gap-3">
      {Icon && <Icon className="w-5 h-5 text-amber-600 flex-shrink-0" />}
      <p className="text-sm text-amber-800">{message}</p>
    </div>
  );
};

export default WarningAlert;
