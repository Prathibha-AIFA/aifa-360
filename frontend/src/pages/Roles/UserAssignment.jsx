import React, { useState, useEffect } from 'react';
import { Lock, Cloud } from 'lucide-react';
import { api } from '@/utils/api';
import { useAdminContext } from '@/contexts/AdminContext';
import { getUserOperationalRoles, getAvailableRolesForUser } from '@/utils/helpers';
import UserAvatar from '@/components/common/Avatar/UserAvatar';
import RoleBadge from '@/components/common/Badge/RoleBadge';
import EntityAuditTrail from '@/components/EntityAuditTrail';

const UserAssignment = () => {
  const { users, functionalRoles, operationalRoles, domains, reload } = useAdminContext();
  const [showAddRoleDropdown, setShowAddRoleDropdown] = useState(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showAddRoleDropdown && !event.target.closest('.role-dropdown-container')) {
        setShowAddRoleDropdown(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showAddRoleDropdown]);

  const handleRemoveOperationalRole = async (userId, roleId) => {
    try {
      await api.delete(`/users/${userId}/operational-roles/${roleId}`);
      await new Promise(resolve => setTimeout(resolve, 100));
      await reload();
    } catch (err) {
      console.error('Failed to remove role:', err);
      alert('Failed to remove role: ' + err.message);
    }
  };

  const handleAddOperationalRole = async (userId, roleId) => {
    try {
      await api.post(`/users/${userId}/operational-roles/${roleId}`, {});
      setShowAddRoleDropdown(null);
      await new Promise(resolve => setTimeout(resolve, 100));
      await reload();
    } catch (err) {
      console.error('Failed to add role:', err);
      alert('Failed to add role: ' + err.message);
    }
  };

  const getFunctionalRoleName = (code) => {
    if (!code) return null;
    return functionalRoles.find(r => r.code === code);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">User Role Assignment</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Assign operational roles to users</p>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 space-y-4">
        {users.map((user) => {
          const funcRole = getFunctionalRoleName(user.functionalRoleCode);
          return (
            <div key={`${user.id}-${JSON.stringify(user.operationalRoleIds)}`} className="border dark:border-gray-700 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <UserAvatar name={user.name} />
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white">{user.name}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">{user.email}</div>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">
                    Functional Role
                    <Lock className="w-3 h-3 inline ml-1 text-gray-400" />
                  </label>
                  <div className="w-full px-3 py-2 border rounded-lg text-sm bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600">
                    {funcRole ? (
                      <div className="flex items-center gap-2">
                        <span className="text-gray-900 dark:text-gray-200">{funcRole.name}</span>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded text-[10px] text-blue-600 dark:text-blue-400">
                          <Cloud className="w-2.5 h-2.5" />
                          Azure AD
                        </span>
                      </div>
                    ) : (
                      <span className="text-gray-400 dark:text-gray-500">None (set in Azure AD)</span>
                    )}
                  </div>
                  {funcRole && (
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                      Grants approval in: {funcRole.domainCodes.map(d => domains.find(dom => dom.code === d)?.name).join(', ')}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">Operational Roles</label>
                  <div className="flex flex-wrap gap-1">
                    {getUserOperationalRoles(user, operationalRoles).map((role) => (
                      <RoleBadge
                        key={role.id}
                        roleName={role.name}
                        removable={true}
                        onRemove={() => handleRemoveOperationalRole(user.id, role.id)}
                      />
                    ))}
                    <div className="relative role-dropdown-container">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setShowAddRoleDropdown(showAddRoleDropdown === user.id ? null : user.id);
                        }}
                        className="px-2 py-1 border border-dashed border-gray-300 dark:border-gray-600 text-gray-400 rounded text-xs hover:border-indigo-400 hover:text-indigo-500 dark:hover:border-indigo-500"
                      >
                        + Add
                      </button>
                      {showAddRoleDropdown === user.id && (
                        <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-700 border dark:border-gray-600 rounded-lg shadow-lg z-50 min-w-[150px]">
                          {getAvailableRolesForUser(user, operationalRoles).length === 0 ? (
                            <div className="px-3 py-2 text-xs text-gray-400">No roles available</div>
                          ) : (
                            getAvailableRolesForUser(user, operationalRoles).map((role) => (
                              <button
                                type="button"
                                key={role.id}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleAddOperationalRole(user.id, role.id);
                                }}
                                className="w-full text-left px-3 py-2 text-sm dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                              >
                                {role.name}
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <EntityAuditTrail entityType="User" title="User Role Changes Log" />
    </div>
  );
};

export default UserAssignment;
