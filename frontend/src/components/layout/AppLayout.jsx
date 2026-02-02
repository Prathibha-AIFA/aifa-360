import React from 'react';

const AppLayout = ({ header, sidebar, children }) => {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {header}
      <div className="flex">
        {sidebar}
        {children}
      </div>
    </div>
  );
};

export default AppLayout;
