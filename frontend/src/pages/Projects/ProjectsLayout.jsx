import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useAdminContext } from '@/contexts/AdminContext';
import AppHeader from '@/components/layout/AppHeader';
import Sidebar from '@/components/layout/Sidebar';
import { topLevelMenuItems, roleTabs, mySpaceTabs } from '@/constants/menuItems';
import ErrorDisplay from '@/components/common/Loading/ErrorDisplay';

const SkeletonHeader = () => (
  <div>
    <div className="bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-700 dark:to-purple-700 border-b dark:border-gray-700 px-6 py-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-white/20 rounded-lg" />
          <div>
            <div className="h-5 w-20 bg-white/20 rounded" />
            <div className="h-3 w-36 bg-white/10 rounded mt-1" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-8 w-64 bg-white/10 rounded-lg" />
          <div className="h-8 w-8 bg-white/10 rounded-lg" />
          <div className="h-8 w-8 bg-white/10 rounded-full" />
          <div className="h-8 w-8 bg-white/10 rounded-lg" />
        </div>
      </div>
    </div>
  </div>
);

const SkeletonSidebar = () => (
  <div className="w-64 bg-white dark:bg-gray-800 border-r dark:border-gray-700 min-h-screen p-4">
    <div className="flex justify-end mb-2">
      <div className="h-7 w-7 bg-gray-200 dark:bg-gray-700 rounded-lg" />
    </div>
    <div className="space-y-2">
      {[...Array(7)].map((_, i) => (
        <div key={i} className="flex items-center gap-2 px-3 py-2 animate-pulse">
          <div className="h-4 w-4 bg-gray-200 dark:bg-gray-700 rounded" />
          <div className={`h-4 bg-gray-200 dark:bg-gray-700 rounded ${i % 2 === 0 ? 'w-24' : 'w-32'}`} />
        </div>
      ))}
    </div>
  </div>
);

const SkeletonContent = () => (
  <div className="animate-pulse p-6">
    <div className="h-7 w-48 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
    <div className="h-4 w-64 bg-gray-200 dark:bg-gray-700 rounded mb-6" />
    <div className="bg-white dark:bg-gray-800 rounded-lg border dark:border-gray-700 p-6">
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-10 w-full bg-gray-200 dark:bg-gray-700 rounded" />
        ))}
      </div>
    </div>
  </div>
);

const ProjectsLayout = () => {
  const { loading, error, reload } = useAdminContext();
  const [isRoleMenuExpanded, setIsRoleMenuExpanded] = useState(true);
  const [isMySpaceExpanded, setIsMySpaceExpanded] = useState(true);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  if (error) {
    return <ErrorDisplay error={error} onRetry={reload} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {loading ? <SkeletonHeader /> : <AppHeader />}
      <div className="flex">
        {loading ? (
          <SkeletonSidebar />
        ) : (
          <Sidebar
            isRoleMenuExpanded={isRoleMenuExpanded}
            setIsRoleMenuExpanded={setIsRoleMenuExpanded}
            isMySpaceExpanded={isMySpaceExpanded}
            setIsMySpaceExpanded={setIsMySpaceExpanded}
            isSidebarCollapsed={isSidebarCollapsed}
            setIsSidebarCollapsed={setIsSidebarCollapsed}
            topLevelMenuItems={topLevelMenuItems}
            roleTabs={roleTabs}
            mySpaceTabs={mySpaceTabs}
          />
        )}
        <div className="flex-1 overflow-auto">
          {loading ? <SkeletonContent /> : <Outlet />}
        </div>
      </div>
    </div>
  );
};

export default ProjectsLayout;
