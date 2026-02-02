import { useState } from 'react';
import { Settings, Sun, Moon, Monitor, Bell, ShieldCheck, Shield, ShieldOff, Sliders, HelpCircle, X, Eye } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminContext } from '@/contexts/AdminContext';

const AccountSettings = () => {
  const { themeMode, setTheme } = useTheme();
  const {
    currentUser,
    accessControlEnabled, toggleAccessControl,
    setSimulatedPermissions, isSimulating,
  } = useAuth();
  const { functionalRoles, operationalRoles, permissions: allPermissions } = useAdminContext();

  const isSystemAdmin = currentUser?.functionalRoleCode === 'SYSTEM_ADMIN';

  // Role simulator local form state
  const [simFunctionalRole, setSimFunctionalRole] = useState('');
  const [simOperationalRoles, setSimOperationalRoles] = useState([]);

  const applySimulation = (funcCode, opRoleIds) => {
    if (!funcCode && opRoleIds.length === 0) {
      setSimulatedPermissions(null);
      return;
    }
    const permSet = new Set();
    if (funcCode) {
      const funcRole = functionalRoles.find(r => r.code === funcCode);
      if (funcRole) {
        for (const perm of allPermissions) {
          if (funcRole.domainCodes.includes(perm.domainCode)) {
            permSet.add(perm.code);
          }
        }
      }
    }
    for (const roleId of opRoleIds) {
      const opRole = operationalRoles.find(r => r.id === roleId);
      if (opRole && opRole.permissionCodes) {
        for (const code of opRole.permissionCodes) {
          permSet.add(code);
        }
      }
    }
    setSimulatedPermissions(Array.from(permSet));
  };

  const clearSimulation = () => {
    setSimFunctionalRole('');
    setSimOperationalRoles([]);
    setSimulatedPermissions(null);
  };

  const themes = [
    { id: 'light', name: 'Light', icon: Sun },
    { id: 'dark', name: 'Dark', icon: Moon },
    { id: 'system', name: 'System', icon: Monitor },
  ];

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
          <Settings size={22} className="text-indigo-600 dark:text-indigo-400" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Account Settings</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Manage your preferences and application settings</p>
        </div>
      </div>

      <div className="space-y-5">
        {/* Appearance */}
        <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wide mb-4">Appearance</h2>
          <div className="flex gap-3">
            {themes.map((theme) => {
              const Icon = theme.icon;
              const isActive = themeMode === theme.id;
              return (
                <button
                  key={theme.id}
                  onClick={() => setTheme(theme.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                    isActive
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-500'
                      : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  <Icon size={16} />
                  {theme.name}
                </button>
              );
            })}
          </div>
        </section>

        {/* General Settings */}
        <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wide mb-2">General Settings</h2>
          <p className="text-sm text-gray-400 dark:text-gray-500">General application preferences will appear here.</p>
        </section>

        {/* Notifications */}
        <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <div className="flex items-center gap-2 mb-2">
            <Bell size={16} className="text-gray-500 dark:text-gray-400" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wide">Notifications</h2>
          </div>
          <p className="text-sm text-gray-400 dark:text-gray-500">Notification preferences will appear here.</p>
        </section>

        {/* Security & Privacy */}
        <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck size={16} className="text-gray-500 dark:text-gray-400" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wide">Security & Privacy</h2>
          </div>
          <p className="text-sm text-gray-400 dark:text-gray-500">Security and privacy settings will appear here.</p>
        </section>

        {/* Developer Tools — SYSTEM_ADMIN only */}
        {isSystemAdmin && (
          <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Eye size={16} className="text-gray-500 dark:text-gray-400" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wide">Developer Tools</h2>
            </div>

            {/* Permission Enforcement Toggle */}
            <div className="flex items-center justify-between py-3 border-b dark:border-gray-700">
              <div className="flex items-center gap-3">
                {accessControlEnabled
                  ? <Shield size={18} className="text-green-600" />
                  : <ShieldOff size={18} className="text-amber-500" />
                }
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">Permission Enforcement</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {accessControlEnabled ? 'Access control is active' : 'All screens are accessible (testing mode)'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  toggleAccessControl(!accessControlEnabled);
                  if (accessControlEnabled) {
                    clearSimulation();
                  }
                }}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  accessControlEnabled ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  accessControlEnabled ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>

            {/* Role Simulator — only when enforcement is ON */}
            {accessControlEnabled && (
              <div className="pt-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">Role Simulator</p>
                  {isSimulating && (
                    <button
                      onClick={clearSimulation}
                      className="text-xs text-red-500 hover:text-red-600 flex items-center gap-1"
                    >
                      <X size={12} />
                      Clear Simulation
                    </button>
                  )}
                </div>

                {/* Functional Role Select */}
                <div className="mb-3">
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Functional Role</label>
                  <select
                    value={simFunctionalRole}
                    onChange={(e) => {
                      const value = e.target.value;
                      setSimFunctionalRole(value);
                      applySimulation(value || null, simOperationalRoles);
                    }}
                    className="w-full text-sm border dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                  >
                    <option value="">-- None --</option>
                    {functionalRoles.map(role => (
                      <option key={role.code} value={role.code}>{role.name}</option>
                    ))}
                  </select>
                </div>

                {/* Operational Roles Checkboxes */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Operational Roles</label>
                  <div className="max-h-40 overflow-y-auto space-y-1.5 border dark:border-gray-600 rounded-lg p-3">
                    {operationalRoles.map(role => (
                      <label
                        key={role.id}
                        className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={simOperationalRoles.includes(role.id)}
                          onChange={(e) => {
                            const newIds = e.target.checked
                              ? [...simOperationalRoles, role.id]
                              : simOperationalRoles.filter(id => id !== role.id);
                            setSimOperationalRoles(newIds);
                            applySimulation(simFunctionalRole || null, newIds);
                          }}
                          className="rounded border-gray-300 dark:border-gray-600"
                        />
                        <span>{role.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* System Preferences */}
        <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <div className="flex items-center gap-2 mb-2">
            <Sliders size={16} className="text-gray-500 dark:text-gray-400" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wide">System Preferences</h2>
          </div>
          <p className="text-sm text-gray-400 dark:text-gray-500">System preferences will appear here.</p>
        </section>

        {/* Help & Support */}
        <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
          <div className="flex items-center gap-2 mb-2">
            <HelpCircle size={16} className="text-gray-500 dark:text-gray-400" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white uppercase tracking-wide">Help & Support</h2>
          </div>
          <p className="text-sm text-gray-400 dark:text-gray-500">Help and support resources will appear here.</p>
        </section>
      </div>
    </div>
  );
};

export default AccountSettings;
