import React, { useState } from 'react';
import { Plus, AlertTriangle, Lock, X } from 'lucide-react';
import { api } from '@/utils/api';
import { useAdminContext } from '@/contexts/AdminContext';
import { getPermissionName } from '@/utils/helpers';
import DomainBadge from '@/components/common/Badge/DomainBadge';
import WarningAlert from '@/components/common/Alert/WarningAlert';
import TableActionButtons from '@/components/common/Table/TableActionButtons';
import EntityAuditTrail from '@/components/EntityAuditTrail';

const OperationalRoles = () => {
  const { operationalRoles, permissions, domains, reload } = useAdminContext();
  const [showOperationalModal, setShowOperationalModal] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [roleForm, setRoleForm] = useState({ name: '', permissionCodes: [] });

  const handleOpenAddRole = () => {
    setEditingRole(null);
    setRoleForm({ name: '', permissionCodes: [] });
    setShowOperationalModal(true);
  };

  const handleOpenEditRole = (role) => {
    setEditingRole(role);
    setRoleForm({ name: role.name, permissionCodes: [...role.permissionCodes] });
    setShowOperationalModal(true);
  };

  const handleTogglePermission = (code) => {
    setRoleForm(prev => ({
      ...prev,
      permissionCodes: prev.permissionCodes.includes(code)
        ? prev.permissionCodes.filter(c => c !== code)
        : [...prev.permissionCodes, code],
    }));
  };

  const handleSaveRole = async () => {
    if (!roleForm.name.trim()) return;
    try {
      if (editingRole) {
        await api.put(`/operational/${editingRole.id}`, roleForm);
      } else {
        await api.post('/operational', roleForm);
      }
      setShowOperationalModal(false);
      reload();
    } catch (err) {
      alert('Failed to save role');
    }
  };

  const handleDeleteRole = async (id) => {
    if (!confirm('Are you sure you want to delete this role?')) return;
    try {
      await api.delete(`/operational/${id}`);
      reload();
    } catch (err) {
      alert('Failed to delete role');
    }
  };

  const handleToggleRoleStatus = async (role) => {
    try {
      await api.put(`/operational/${role.id}`, { isActive: !role.isActive });
      reload();
    } catch (err) {
      alert('Failed to update role status');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Operational Roles</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Configurable roles for day-to-day access (no approval authority)</p>
        </div>
        <button onClick={handleOpenAddRole} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
          <Plus className="w-4 h-4" />
          Add Role
        </button>
      </div>

      <WarningAlert
        icon={AlertTriangle}
        message={<>Operational roles can only include <strong>non-approval</strong> permissions.</>}
      />

      <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700">
        <table className="w-full">
          <thead>
            <tr className="border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Role Name</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Permissions</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Status</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody>
            {operationalRoles.map((role) => (
              <tr key={role.id} className="border-b dark:border-gray-700 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-700">
                <td className="px-4 py-3">
                  <div className="font-medium text-gray-900 dark:text-white">{role.name}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {role.permissionCodes.slice(0, 3).map((p) => (
                      <span key={p} className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded text-xs">
                        {getPermissionName(p, permissions)}
                      </span>
                    ))}
                    {role.permissionCodes.length > 3 && (
                      <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded text-xs">
                        +{role.permissionCodes.length - 3} more
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => handleToggleRoleStatus(role)}
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      role.isActive ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {role.isActive ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <TableActionButtons
                    onEdit={() => handleOpenEditRole(role)}
                    onDelete={() => handleDeleteRole(role.id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Operational Role Modal */}
      {showOperationalModal && (
        <div className="fixed inset-0 bg-black/50 dark:bg-black/70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-lg mx-4 max-h-[80vh] overflow-hidden">
            <div className="px-6 py-4 border-b dark:border-gray-700 flex items-center justify-between">
              <h3 className="text-lg font-semibold dark:text-white">{editingRole ? 'Edit' : 'Add'} Operational Role</h3>
              <button onClick={() => setShowOperationalModal(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Role Name</label>
                <input
                  type="text"
                  value={roleForm.name}
                  onChange={(e) => setRoleForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Project Viewer"
                  className="w-full px-3 py-2 border dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Select Permissions
                  <span className="text-gray-400 font-normal ml-1">(approval permissions not available)</span>
                </label>
                <div className="border dark:border-gray-600 rounded-lg p-3 space-y-2 max-h-48 overflow-y-auto">
                  {permissions.filter(p => !p.isApproval).map((perm) => (
                    <label key={perm.code} className="flex items-center gap-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={roleForm.permissionCodes.includes(perm.code)}
                        onChange={() => handleTogglePermission(perm.code)}
                        className="w-4 h-4 text-indigo-600 rounded"
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-700 dark:text-gray-200">{perm.name}</div>
                        <div className="text-xs text-gray-400 dark:text-gray-500">{perm.code}</div>
                      </div>
                      <DomainBadge domainCode={perm.domainCode} domains={domains} />
                    </label>
                  ))}
                </div>
                <div className="mt-3 p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Approval permissions (locked):</p>
                  <div className="flex flex-wrap gap-1">
                    {permissions.filter(p => p.isApproval).map((perm) => (
                      <span key={perm.code} className="px-2 py-0.5 bg-gray-200 dark:bg-gray-600 text-gray-400 dark:text-gray-500 rounded text-xs flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        {perm.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 flex justify-end gap-3">
              <button onClick={() => setShowOperationalModal(false)} className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg">
                Cancel
              </button>
              <button
                onClick={handleSaveRole}
                disabled={!roleForm.name.trim()}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {editingRole ? 'Save Changes' : 'Create Role'}
              </button>
            </div>
          </div>
        </div>
      )}

      <EntityAuditTrail entityType="OperationalRole" title="Role Changes Log" />
    </div>
  );
};

export default OperationalRoles;
