import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Shield, Lock, ChevronDown, ChevronRight, ChevronLeft, UserCircle } from 'lucide-react';
import { DOMAIN_COLORS } from '@/constants/colors';
import { useAdminContext } from '@/contexts/AdminContext';
import { useAuth } from '@/contexts/AuthContext';

const Sidebar = ({
  isRoleMenuExpanded,
  setIsRoleMenuExpanded,
  isMySpaceExpanded,
  setIsMySpaceExpanded,
  isSidebarCollapsed,
  setIsSidebarCollapsed,
  topLevelMenuItems,
  roleTabs,
  mySpaceTabs,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { domains } = useAdminContext();
  const { canAccess } = useAuth();

  // Filter items based on user's effective permissions
  const belowMySpaceIds = ['configuration', 'audit-logs'];
  const visibleTopLevel = topLevelMenuItems.filter(item => canAccess(item.requiredPermissions) && !belowMySpaceIds.includes(item.id));
  const visibleBelowMySpace = topLevelMenuItems.filter(item => canAccess(item.requiredPermissions) && belowMySpaceIds.includes(item.id));
  const visibleMySpace = mySpaceTabs?.filter(tab => canAccess(tab.requiredPermissions));
  const visibleRoleTabs = roleTabs.filter(tab => canAccess(tab.requiredPermissions));

  const routeMap = {
    'dashboard': '/dashboard',
    'employees': '/employees',
    'projects': '/projects',
    'my-allocations': '/my-allocations',
    'my-profile': '/my-profile',
    'my-skills': '/my-skills',
    'my-certifications': '/my-certifications',
    'my-documents': '/my-documents',
    'resource-allocation': '/resource-allocation',
    'configuration': '/configuration',
    'audit-logs': '/audit-logs',
    'functional': '/roles/functional',
    'operational': '/roles/operational',
    'users': '/roles/users',
    'cost-centres': '/costCentres',
  };

  const handleMenuClick = (item) => {
    navigate(routeMap[item.id]);
  };

  const isActive = (itemId) => {
    const route = routeMap[itemId];
    return location.pathname.startsWith(route);
  };
  return (
    <div className={`${isSidebarCollapsed ? 'w-16' : 'w-64'} bg-white dark:bg-gray-800 border-r dark:border-gray-700 min-h-screen p-4 transition-all duration-300 relative group/sidebar`}>
      {/* Toggle Button */}
      <div className={`flex ${isSidebarCollapsed ? 'justify-center' : 'justify-end'} mb-2`}>
        <button
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:text-indigo-400 dark:hover:bg-indigo-900/30 transition-all duration-200"
          title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isSidebarCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      <nav className="space-y-2">
        {/* Top-level Menu Items */}
        {visibleTopLevel.map((item) => (
          <button
            key={item.id}
            onClick={() => handleMenuClick(item)}
            className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between'} px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              isActive(item.id) ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
            title={isSidebarCollapsed ? item.name : ''}
          >
            <div className="flex items-center gap-2">
              <item.icon className="w-4 h-4" />
              {!isSidebarCollapsed && <span>{item.name}</span>}
            </div>
            {!isSidebarCollapsed && item.locked && <Lock className="w-3 h-3 text-gray-400 dark:text-gray-500" />}
          </button>
        ))}

        {/* My Space Category — hidden when no visible tabs */}
        {visibleMySpace && visibleMySpace.length > 0 && (
          !isSidebarCollapsed ? (
            <div className="mt-4">
              <button
                onClick={() => setIsMySpaceExpanded(!isMySpaceExpanded)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <UserCircle className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>My Space</span>
                </div>
                {isMySpaceExpanded ? (
                  <ChevronDown className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                )}
              </button>

              {isMySpaceExpanded && (
                <div className="ml-4 mt-1 space-y-1 border-l-2 border-gray-200 dark:border-gray-700 pl-2">
                  {visibleMySpace.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => navigate(routeMap[tab.id])}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isActive(tab.id) ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <tab.icon className="w-4 h-4" />
                        {tab.name}
                      </div>
                      {tab.locked && <Lock className="w-3 h-3 text-gray-400 dark:text-gray-500" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4">
              <div className="flex flex-col items-center gap-1">
                {visibleMySpace.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => navigate(routeMap[tab.id])}
                    className={`w-full flex items-center justify-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive(tab.id) ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                    title={tab.name}
                  >
                    <tab.icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>
          )
        )}

        {/* Configuration & Audit Logs — below My Space */}
        {visibleBelowMySpace.map((item) => (
          <button
            key={item.id}
            onClick={() => handleMenuClick(item)}
            className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between'} px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              isActive(item.id) ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
            title={isSidebarCollapsed ? item.name : ''}
          >
            <div className="flex items-center gap-2">
              <item.icon className="w-4 h-4" />
              {!isSidebarCollapsed && <span>{item.name}</span>}
            </div>
            {!isSidebarCollapsed && item.locked && <Lock className="w-3 h-3 text-gray-400 dark:text-gray-500" />}
          </button>
        ))}

        {/* Role & Access Management Category — hidden when no visible tabs */}
        {visibleRoleTabs.length > 0 && (
          !isSidebarCollapsed ? (
            <div className="mt-4">
              <button
                onClick={() => setIsRoleMenuExpanded(!isRoleMenuExpanded)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Role & Access</span>
                </div>
                {isRoleMenuExpanded ? (
                  <ChevronDown className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                )}
              </button>

              {/* Submenu Items */}
              {isRoleMenuExpanded && (
                <div className="ml-4 mt-1 space-y-1 border-l-2 border-gray-200 dark:border-gray-700 pl-2">
                  {visibleRoleTabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => navigate(routeMap[tab.id])}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isActive(tab.id) ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <tab.icon className="w-4 h-4" />
                        {tab.name}
                      </div>
                      {tab.locked && <Lock className="w-3 h-3 text-gray-400 dark:text-gray-500" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4">
              <div className="flex flex-col items-center gap-1">
                {visibleRoleTabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => navigate(routeMap[tab.id])}
                    className={`w-full flex items-center justify-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive(tab.id) ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                    title={tab.name}
                  >
                    <tab.icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>
          )
        )}
      </nav>

      {!isSidebarCollapsed && (
        <div className="mt-8 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">Approval Domains</h3>
          <div className="space-y-2">
            {domains.map((domain) => (
              <div key={domain.code} className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${DOMAIN_COLORS[domain.code]?.split(' ')[0] || 'bg-gray-400'}`}></span>
                <span className="text-xs text-gray-600 dark:text-gray-300">{domain.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Sidebar;
