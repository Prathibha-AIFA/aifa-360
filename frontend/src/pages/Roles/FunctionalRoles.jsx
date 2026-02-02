import React, { useState } from 'react';
import { Lock, Info, X, Users } from 'lucide-react';
import { useAdminContext } from '@/contexts/AdminContext';
import { api } from '@/utils/api';
import DomainBadge from '@/components/common/Badge/DomainBadge';
import InfoAlert from '@/components/common/Alert/InfoAlert';
import UserAvatar from '@/components/common/Avatar/UserAvatar';

const FunctionalRoles = () => {
  const { functionalRoles, domains } = useAdminContext();
  const [selectedFunctionalRole, setSelectedFunctionalRole] = useState(null);
  const [usersModal, setUsersModal] = useState(null);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersList, setUsersList] = useState([]);

  const handleViewUsers = async (role) => {
    setUsersModal(role);
    setUsersLoading(true);
    try {
      const data = await api.get(`/functional/${role.code}/users`);
      setUsersList(data);
    } catch (err) {
      alert('Failed to load users for this role');
      setUsersList([]);
    } finally {
      setUsersLoading(false);
    }
  };

  const closeUsersModal = () => {
    setUsersModal(null);
    setUsersList([]);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Functional Roles</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">System-defined roles with approval authority (read-only)</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded-lg">
          <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span className="text-sm text-amber-700 dark:text-amber-300">These roles cannot be modified</span>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700">
        <table className="w-full">
          <thead>
            <tr className="border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Role</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Approval Domains</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Assigned Users</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody>
            {functionalRoles.map((role) => (
              <tr key={role.code} className="border-b dark:border-gray-700 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-700">
                <td className="px-4 py-3">
                  <div className="font-medium text-gray-900 dark:text-white">{role.name}</div>
                  <div className="text-xs text-gray-400 dark:text-gray-500">{role.code}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {role.domainCodes.map((d) => (
                      <DomainBadge key={d} domainCode={d} domains={domains} />
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => handleViewUsers(role)}
                    className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 hover:underline transition-colors"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>{role.users} user(s)</span>
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => setSelectedFunctionalRole(role)} className="text-indigo-600 dark:text-indigo-400 text-sm hover:underline">
                    View Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <InfoAlert
        icon={Info}
        title="About Functional Roles"
        message="Functional roles are synced from Azure AD. They define approval authority boundaries for compliance and segregation of duties. Role assignments are managed in Azure AD and automatically synced when users log in."
      />

      {/* Functional Role Detail Modal */}
      {selectedFunctionalRole && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-lg mx-4">
            <div className="px-6 py-4 border-b dark:border-gray-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                <h3 className="text-lg font-semibold dark:text-white">{selectedFunctionalRole.name}</h3>
              </div>
              <button onClick={() => setSelectedFunctionalRole(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">Role Code</label>
                <p className="text-gray-700 dark:text-gray-200 font-mono bg-gray-50 dark:bg-gray-700 px-3 py-2 rounded">{selectedFunctionalRole.code}</p>
              </div>
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">Approval Domains</label>
                <div className="flex flex-wrap gap-2">
                  {selectedFunctionalRole.domainCodes.map((d) => (
                    <DomainBadge key={d} domainCode={d} domains={domains} />
                  ))}
                </div>
              </div>
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">Can Approve</label>
                <ul className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
                  {selectedFunctionalRole.domainCodes.map((d) => (
                    <li key={d}>• All {domains.find(dom => dom.code === d)?.name} requests</li>
                  ))}
                </ul>
              </div>
              <div className="p-3 bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded-lg text-sm text-amber-800 dark:text-amber-300">
                <strong>Note:</strong> This role is system-defined and synced from Azure AD. It cannot be edited here.
              </div>
            </div>
            <div className="px-6 py-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 flex justify-end">
              <button onClick={() => setSelectedFunctionalRole(null)} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Users With Role Modal */}
      {usersModal && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-md mx-4">
            <div className="px-6 py-4 border-b dark:border-gray-700 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold dark:text-white">Users with {usersModal.name}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Synced from Azure AD on login</p>
              </div>
              <button onClick={closeUsersModal} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              {usersLoading ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">Loading users...</div>
              ) : usersList.length === 0 ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">No users assigned to this role</div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {usersList.map((user) => (
                    <div key={user.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
                      <UserAvatar name={user.name} />
                      <div>
                        <div className="font-medium text-sm text-gray-900 dark:text-white">{user.name}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{user.email}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 flex justify-end">
              <button onClick={closeUsersModal} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FunctionalRoles;
