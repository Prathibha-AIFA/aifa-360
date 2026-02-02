import React from 'react';

/**
 * InfoAlert - Display blue info alert box
 *
 * Props:
 * - title (string): Alert title
 * - message (string): Alert message
 * - icon (ReactComponent): Lucide-react icon component
 */
const InfoAlert = ({ title, message, icon: Icon }) => {
  return (
    <div className="p-4 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg flex gap-3">
      {Icon && <Icon className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />}
      <div className="text-sm text-blue-800 dark:text-blue-300">
        {title && <p className="font-medium">{title}</p>}
        {message && <p className={title ? 'mt-1' : ''}>{message}</p>}
      </div>
    </div>
  );
};

export default InfoAlert;
