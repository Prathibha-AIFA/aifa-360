import React, { useState, useEffect } from 'react';
import { Shield, Lock, Settings, Users, Plus, Edit2, Trash2, X, Info, AlertTriangle, Loader2, ChevronDown, ChevronRight, LayoutDashboard, FolderKanban, FileText, Clock, BarChart3, DollarSign } from 'lucide-react';

const API_BASE = '/api/roles';

// API Functions
const api = {
  get: async (endpoint) => {
    // Add cache-busting timestamp
    const separator = endpoint.includes('?') ? '&' : '?';
    const url = `${API_BASE}${endpoint}${separator}_t=${Date.now()}`;
    const res = await fetch(url, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' }
    });
    if (!res.ok) throw new Error('Request failed');
    return res.json();
  },
  post: async (endpoint, data) => {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Request failed');
    return res.json();
  },
  put: async (endpoint, data) => {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Request failed');
    return res.json();
  },
  delete: async (endpoint) => {
    const res = await fetch(`${API_BASE}${endpoint}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Request failed');
    return res.json();
  },
};

const DOMAIN_COLORS = {
  FINANCE: 'bg-green-100 text-green-800',
  HR: 'bg-purple-100 text-purple-800',
  PROJECT: 'bg-blue-100 text-blue-800',
  RESOURCE: 'bg-orange-100 text-orange-800',
};

const DomainBadge = ({ domainCode, domains }) => {
  const domain = domains.find(d => d.code === domainCode);
  const color = DOMAIN_COLORS[domainCode] || 'bg-gray-100 text-gray-800';
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${color}`}>
      {domain?.name || domainCode}
    </span>
  );
};

const AdminUI = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isRoleMenuExpanded, setIsRoleMenuExpanded] = useState(true);

  // Data state
  const [domains, setDomains] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [functionalRoles, setFunctionalRoles] = useState([]);
  const [operationalRoles, setOperationalRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const [employees, setEmployees] = useState([]);

  // UI state
  const [selectedFunctionalRole, setSelectedFunctionalRole] = useState(null);
  const [showOperationalModal, setShowOperationalModal] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [showAddRoleDropdown, setShowAddRoleDropdown] = useState(null);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [sameAsPresent, setSameAsPresent] = useState(false);

  // Form state
  const [roleForm, setRoleForm] = useState({ name: '', permissionCodes: [] });
  const [employeeForm, setEmployeeForm] = useState({
    employeeId: '',
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: 'Male',
    contactNumber: '',
    presentAddress: '',
    permanentAddress: '',
    personalEmail: '',
    education: '',
    bloodGroup: 'A+',
    photoPath: '',
    coreSkills: '',
    primaryTechnology: '',
    experienceYears: 0,
    experienceMonths: 0,
    role: '',
    dateOfJoining: '',
    designation: '',
    department: '',
    companyEmail: '',
    reportingToId: null,
    throughOtherPartner: '',
    employeeLocation: '',
    resumePath: '',
    isOffshore: false,
    region: '',
    isActive: true,
  });

  // Load data on mount
  useEffect(() => {
    loadAllData();
  }, []);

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

  // Optional: Uncomment for debugging
  // useEffect(() => {
  //   console.log('Data updated - Users:', users.length, 'Roles:', operationalRoles.length);
  // }, [users, operationalRoles]);

  const loadAllData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [domainsData, permsData, funcRoles, opRoles, usersData, employeesData] = await Promise.all([
        api.get('/domains'),
        api.get('/permissions'),
        api.get('/functional'),
        api.get('/operational'),
        api.get('/users'),
        fetch('/api/employees').then(r => r.json()),
      ]);
      setDomains(domainsData);
      setPermissions(permsData);
      setFunctionalRoles(funcRoles);
      setOperationalRoles(opRoles);
      setUsers(usersData);
      setEmployees(employeesData);
    } catch (err) {
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Operational Role handlers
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
      loadAllData();
    } catch (err) {
      alert('Failed to save role');
    }
  };

  const handleDeleteRole = async (id) => {
    if (!confirm('Are you sure you want to delete this role?')) return;
    try {
      await api.delete(`/operational/${id}`);
      loadAllData();
    } catch (err) {
      alert('Failed to delete role');
    }
  };

  const handleToggleRoleStatus = async (role) => {
    try {
      await api.put(`/operational/${role.id}`, { isActive: !role.isActive });
      loadAllData();
    } catch (err) {
      alert('Failed to update role status');
    }
  };

  // User role handlers
  const handleUpdateUserFunctionalRole = async (userId, roleCode) => {
    try {
      await api.put(`/users/${userId}/roles`, { functionalRoleCode: roleCode || null });
      loadAllData();
    } catch (err) {
      alert('Failed to update user role');
    }
  };

  const handleRemoveOperationalRole = async (userId, roleId) => {
    try {
      await api.delete(`/users/${userId}/operational-roles/${roleId}`);
      await new Promise(resolve => setTimeout(resolve, 100));
      await loadAllData();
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
      await loadAllData();
    } catch (err) {
      console.error('Failed to add role:', err);
      alert('Failed to add role: ' + err.message);
    }
  };

  const getPermissionName = (code) => permissions.find(p => p.code === code)?.name || code;
  const getOperationalRoleName = (id) => operationalRoles.find(r => r.id == id)?.name || `Role ${id}`; // Use == for type coercion
  const getUserOperationalRoles = (user) => (user.operationalRoleIds || []).map(id => operationalRoles.find(r => r.id == id)).filter(Boolean); // Use == for type coercion
  const getAvailableRolesForUser = (user) => operationalRoles.filter(r => r.isActive && !(user.operationalRoleIds || []).map(Number).includes(r.id)); // Convert to numbers

  // Employee handlers
  const handleOpenAddEmployee = () => {
    setEditingEmployee(null);
    setEmployeeForm({
      employeeId: '',
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      gender: 'Male',
      contactNumber: '',
      presentAddress: '',
      permanentAddress: '',
      personalEmail: '',
      education: '',
      bloodGroup: 'A+',
      photoPath: '',
      coreSkills: '',
      primaryTechnology: '',
      experienceYears: 0,
      experienceMonths: 0,
      role: '',
      dateOfJoining: '',
      designation: '',
      department: '',
      companyEmail: '',
      reportingToId: null,
      throughOtherPartner: '',
      employeeLocation: '',
      resumePath: '',
      isOffshore: false,
      region: '',
      isActive: true,
    });
    setSameAsPresent(false);
    setShowEmployeeModal(true);
  };

  const handleOpenEditEmployee = (employee) => {
    setEditingEmployee(employee);
    setEmployeeForm({
      employeeId: employee.employeeId,
      firstName: employee.firstName,
      lastName: employee.lastName || '',
      dateOfBirth: employee.dateOfBirth.split('T')[0],
      gender: employee.gender,
      contactNumber: employee.contactNumber,
      presentAddress: employee.presentAddress,
      permanentAddress: employee.permanentAddress,
      personalEmail: employee.personalEmail,
      education: employee.education,
      bloodGroup: employee.bloodGroup,
      photoPath: employee.photoPath || '',
      coreSkills: employee.coreSkills,
      primaryTechnology: employee.primaryTechnology,
      experienceYears: employee.experienceYears,
      experienceMonths: employee.experienceMonths,
      role: employee.role,
      dateOfJoining: employee.dateOfJoining.split('T')[0],
      designation: employee.designation,
      department: employee.department,
      companyEmail: employee.companyEmail,
      reportingToId: employee.reportingToId,
      throughOtherPartner: employee.throughOtherPartner || '',
      employeeLocation: employee.employeeLocation,
      resumePath: employee.resumePath || '',
      isOffshore: employee.isOffshore,
      region: employee.region,
      isActive: employee.isActive,
    });
    setSameAsPresent(employee.presentAddress === employee.permanentAddress);
    setShowEmployeeModal(true);
  };

  const handleSaveEmployee = async () => {
    try {
      if (editingEmployee) {
        await fetch(`/api/employees/${editingEmployee.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(employeeForm),
        });
      } else {
        await fetch('/api/employees', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(employeeForm),
        });
      }
      setShowEmployeeModal(false);
      loadAllData();
    } catch (err) {
      alert('Failed to save employee');
    }
  };

  const handleDeleteEmployee = async (id) => {
    if (!confirm('Are you sure you want to delete this employee?')) return;
    try {
      await fetch(`/api/employees/${id}`, { method: 'DELETE' });
      loadAllData();
    } catch (err) {
      alert('Failed to delete employee');
    }
  };

  const handleEmployeeFormChange = (field, value) => {
    setEmployeeForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSameAsPresentChange = (checked) => {
    setSameAsPresent(checked);
    if (checked) {
      setEmployeeForm(prev => ({
        ...prev,
        permanentAddress: prev.presentAddress,
      }));
    }
  };

  // Role & Access Management submenu tabs
  const roleTabs = [
    { id: 'functional', name: 'Functional Roles', icon: Lock, locked: true },
    { id: 'operational', name: 'Operational Roles', icon: Settings, locked: false },
    { id: 'users', name: 'User Assignment', icon: Users, locked: false },
  ];

  // Top-level menu items
  const topLevelMenuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard, locked: false },
    { id: 'employees', name: 'Employees', icon: Users, locked: false },
    { id: 'projects', name: 'Projects', icon: FolderKanban, locked: false },
    { id: 'configuration', name: 'Configuration', icon: Settings, locked: false },
    { id: 'audit-logs', name: 'Audit Logs', icon: Clock, locked: false },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button onClick={loadAllData} className="px-4 py-2 bg-indigo-600 text-white rounded-lg">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 border-b px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-lg">
            <span className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">A</span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">AiFA Labs</h1>
            <p className="text-sm text-indigo-100">Enterprise Management System</p>
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <div className="w-64 bg-white border-r min-h-screen p-4">
          <nav className="space-y-2">
            {/* Top-level Menu Items */}
            {topLevelMenuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === item.id ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <item.icon className="w-4 h-4" />
                  {item.name}
                </div>
                {item.locked && <Lock className="w-3 h-3 text-gray-400" />}
              </button>
            ))}

            {/* Role & Access Management Category */}
            <div className="mt-4">
              <button
                onClick={() => setIsRoleMenuExpanded(!isRoleMenuExpanded)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-indigo-600" />
                  <span>Role & Access</span>
                </div>
                {isRoleMenuExpanded ? (
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                )}
              </button>

              {/* Submenu Items */}
              {isRoleMenuExpanded && (
                <div className="ml-4 mt-1 space-y-1 border-l-2 border-gray-200 pl-2">
                  {roleTabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        activeTab === tab.id ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <tab.icon className="w-4 h-4" />
                        {tab.name}
                      </div>
                      {tab.locked && <Lock className="w-3 h-3 text-gray-400" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </nav>

          <div className="mt-8 p-3 bg-gray-50 rounded-lg">
            <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">Approval Domains</h3>
            <div className="space-y-2">
              {domains.map((domain) => (
                <div key={domain.code} className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${DOMAIN_COLORS[domain.code]?.split(' ')[0] || 'bg-gray-400'}`}></span>
                  <span className="text-xs text-gray-600">{domain.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-6">
          {/* Functional Roles Tab */}
          {activeTab === 'functional' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Functional Roles</h2>
                  <p className="text-sm text-gray-500">System-defined roles with approval authority (read-only)</p>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg">
                  <Lock className="w-4 h-4 text-amber-600" />
                  <span className="text-sm text-amber-700">These roles cannot be modified</span>
                </div>
              </div>

              <div className="bg-white rounded-xl border">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Role</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Approval Domains</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Assigned Users</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {functionalRoles.map((role) => (
                      <tr key={role.code} className="border-b last:border-b-0 hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">{role.name}</div>
                          <div className="text-xs text-gray-400">{role.code}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {role.domainCodes.map((d) => (
                              <DomainBadge key={d} domainCode={d} domains={domains} />
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-gray-600">{role.users} user(s)</span>
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => setSelectedFunctionalRole(role)} className="text-indigo-600 text-sm hover:underline">
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg flex gap-3">
                <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-800">
                  <p className="font-medium">Why can't I edit these?</p>
                  <p className="mt-1">Functional roles define approval authority boundaries for compliance and segregation of duties. This is enforced at the system level.</p>
                </div>
              </div>
            </div>
          )}

          {/* Operational Roles Tab */}
          {activeTab === 'operational' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Operational Roles</h2>
                  <p className="text-sm text-gray-500">Configurable roles for day-to-day access (no approval authority)</p>
                </div>
                <button onClick={handleOpenAddRole} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
                  <Plus className="w-4 h-4" />
                  Add Role
                </button>
              </div>

              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                <p className="text-sm text-amber-800">
                  Operational roles can only include <strong>non-approval</strong> permissions.
                </p>
              </div>

              <div className="bg-white rounded-xl border">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Role Name</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Permissions</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {operationalRoles.map((role) => (
                      <tr key={role.id} className="border-b last:border-b-0 hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">{role.name}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {role.permissionCodes.slice(0, 3).map((p) => (
                              <span key={p} className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
                                {getPermissionName(p)}
                              </span>
                            ))}
                            {role.permissionCodes.length > 3 && (
                              <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
                                +{role.permissionCodes.length - 3} more
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleToggleRoleStatus(role)}
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              role.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {role.isActive ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button onClick={() => handleOpenEditRole(role)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded">
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDeleteRole(role.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* User Assignment Tab */}
          {activeTab === 'users' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">User Role Assignment</h2>
                  <p className="text-sm text-gray-500">Assign functional and operational roles to users</p>
                </div>
              </div>

              <div className="bg-white rounded-xl border p-6 space-y-4">
                {users.map((user) => (
                  <div key={`${user.id}-${JSON.stringify(user.operationalRoleIds)}`} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-semibold">
                          {user.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">{user.name}</div>
                          <div className="text-sm text-gray-500">{user.email}</div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">
                          Functional Role
                          <Lock className="w-3 h-3 inline ml-1 text-gray-400" />
                        </label>
                        <select
                          value={user.functionalRoleCode || ''}
                          onChange={(e) => handleUpdateUserFunctionalRole(user.id, e.target.value)}
                          className="w-full px-3 py-2 border rounded-lg text-sm bg-amber-50 border-amber-200"
                        >
                          <option value="">None</option>
                          {functionalRoles.map((role) => (
                            <option key={role.code} value={role.code}>{role.name}</option>
                          ))}
                        </select>
                        {user.functionalRoleCode && (
                          <p className="text-xs text-gray-400 mt-1">
                            Grants approval in: {functionalRoles.find(r => r.code === user.functionalRoleCode)?.domainCodes.map(d => domains.find(dom => dom.code === d)?.name).join(', ')}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Operational Roles</label>
                        <div className="flex flex-wrap gap-1">
                          {getUserOperationalRoles(user).map((role) => (
                            <span key={role.id} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center gap-1">
                              {role.name}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleRemoveOperationalRole(user.id, role.id);
                                }}
                                className="ml-1 hover:text-red-500 focus:outline-none"
                                title="Remove role"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                          <div className="relative role-dropdown-container">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setShowAddRoleDropdown(showAddRoleDropdown === user.id ? null : user.id);
                              }}
                              className="px-2 py-1 border border-dashed border-gray-300 text-gray-400 rounded text-xs hover:border-indigo-400 hover:text-indigo-500"
                            >
                              + Add
                            </button>
                            {showAddRoleDropdown === user.id && (
                              <div className="absolute top-full left-0 mt-1 bg-white border rounded-lg shadow-lg z-50 min-w-[150px]">
                                {getAvailableRolesForUser(user).length === 0 ? (
                                  <div className="px-3 py-2 text-xs text-gray-400">No roles available</div>
                                ) : (
                                  getAvailableRolesForUser(user).map((role) => (
                                    <button
                                      type="button"
                                      key={role.id}
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        handleAddOperationalRole(user.id, role.id);
                                      }}
                                      className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 transition-colors"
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
                ))}
              </div>
            </div>
          )}

          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <div>
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-gray-900">Dashboard</h2>
                <p className="text-sm text-gray-500">Overview of key metrics and activities</p>
              </div>
              <div className="bg-white rounded-xl border p-6">
                <p className="text-gray-500">Dashboard content coming soon...</p>
              </div>
            </div>
          )}

          {/* Employee Tab */}
          {activeTab === 'employees' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Employee Management</h2>
                  <p className="text-sm text-gray-500">Manage employee records and information</p>
                </div>
                <button
                  onClick={handleOpenAddEmployee}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                  <Plus className="w-4 h-4" />
                  Add Employee
                </button>
              </div>

              <div className="bg-white rounded-xl border overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Emp ID</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Name</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Role</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Department</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Experience</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Email</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Contact</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map((emp) => (
                      <tr key={emp.id} className="border-b last:border-b-0 hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">{emp.employeeId}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">
                            {emp.firstName} {emp.lastName}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{emp.role}</td>
                        <td className="px-4 py-3 text-gray-600">{emp.department}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              emp.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {emp.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {emp.experienceYears}y {emp.experienceMonths}m
                        </td>
                        <td className="px-4 py-3 text-gray-600">{emp.companyEmail}</td>
                        <td className="px-4 py-3 text-gray-600">{emp.contactNumber}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleOpenEditEmployee(emp)}
                              className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteEmployee(emp.id)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Projects Tab */}
          {activeTab === 'projects' && (
            <div>
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-gray-900">Projects</h2>
                <p className="text-sm text-gray-500">Manage project information and assignments</p>
              </div>
              <div className="bg-white rounded-xl border p-6">
                <p className="text-gray-500">Projects content coming soon...</p>
              </div>
            </div>
          )}

          {/* Configuration Tab */}
          {activeTab === 'configuration' && (
            <div>
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-gray-900">Configuration</h2>
                <p className="text-sm text-gray-500">System settings and configurations</p>
              </div>
              <div className="bg-white rounded-xl border p-6">
                <p className="text-gray-500">Configuration content coming soon...</p>
              </div>
            </div>
          )}

          {/* Audit Logs Tab */}
          {activeTab === 'audit-logs' && (
            <div>
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-gray-900">Audit Logs</h2>
                <p className="text-sm text-gray-500">Track system activities and changes</p>
              </div>
              <div className="bg-white rounded-xl border p-6">
                <p className="text-gray-500">Audit logs content coming soon...</p>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Functional Role Detail Modal */}
      {selectedFunctionalRole && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-lg mx-4">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-amber-500" />
                <h3 className="text-lg font-semibold">{selectedFunctionalRole.name}</h3>
              </div>
              <button onClick={() => setSelectedFunctionalRole(null)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Role Code</label>
                <p className="text-gray-700 font-mono bg-gray-50 px-3 py-2 rounded">{selectedFunctionalRole.code}</p>
              </div>
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Approval Domains</label>
                <div className="flex flex-wrap gap-2">
                  {selectedFunctionalRole.domainCodes.map((d) => (
                    <DomainBadge key={d} domainCode={d} domains={domains} />
                  ))}
                </div>
              </div>
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Can Approve</label>
                <ul className="text-sm text-gray-600 space-y-1">
                  {selectedFunctionalRole.domainCodes.map((d) => (
                    <li key={d}>• All {domains.find(dom => dom.code === d)?.name} requests</li>
                  ))}
                </ul>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
                <strong>Note:</strong> This role is system-defined and cannot be edited.
              </div>
            </div>
            <div className="px-6 py-4 border-t bg-gray-50 flex justify-end">
              <button onClick={() => setSelectedFunctionalRole(null)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Operational Role Modal */}
      {showOperationalModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-lg mx-4 max-h-[80vh] overflow-hidden">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <h3 className="text-lg font-semibold">{editingRole ? 'Edit' : 'Add'} Operational Role</h3>
              <button onClick={() => setShowOperationalModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role Name</label>
                <input
                  type="text"
                  value={roleForm.name}
                  onChange={(e) => setRoleForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Project Viewer"
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Permissions
                  <span className="text-gray-400 font-normal ml-1">(approval permissions not available)</span>
                </label>
                <div className="border rounded-lg p-3 space-y-2 max-h-48 overflow-y-auto">
                  {permissions.filter(p => !p.isApproval).map((perm) => (
                    <label key={perm.code} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={roleForm.permissionCodes.includes(perm.code)}
                        onChange={() => handleTogglePermission(perm.code)}
                        className="w-4 h-4 text-indigo-600 rounded"
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-700">{perm.name}</div>
                        <div className="text-xs text-gray-400">{perm.code}</div>
                      </div>
                      <DomainBadge domainCode={perm.domainCode} domains={domains} />
                    </label>
                  ))}
                </div>
                <div className="mt-3 p-2 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500 mb-2">Approval permissions (locked):</p>
                  <div className="flex flex-wrap gap-1">
                    {permissions.filter(p => p.isApproval).map((perm) => (
                      <span key={perm.code} className="px-2 py-0.5 bg-gray-200 text-gray-400 rounded text-xs flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        {perm.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t bg-gray-50 flex justify-end gap-3">
              <button onClick={() => setShowOperationalModal(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">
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

      {/* Employee Modal */}
      {showEmployeeModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 border-b flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="text-lg font-semibold">
                {editingEmployee ? 'Edit' : 'Add'} Employee
              </h3>
              <button
                onClick={() => setShowEmployeeModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto" style={{maxHeight: 'calc(90vh - 140px)'}}>
              {/* Personal Details Section */}
              <div className="mb-6">
                <h4 className="text-md font-semibold text-gray-700 mb-4 border-b pb-2">
                  Personal Details
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Employee ID <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={employeeForm.employeeId}
                      onChange={(e) => handleEmployeeFormChange('employeeId', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                      placeholder="EMP001"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      First Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={employeeForm.firstName}
                      onChange={(e) => handleEmployeeFormChange('firstName', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={employeeForm.lastName}
                      onChange={(e) => handleEmployeeFormChange('lastName', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date of Birth <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={employeeForm.dateOfBirth}
                      onChange={(e) => handleEmployeeFormChange('dateOfBirth', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Gender <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={employeeForm.gender}
                      onChange={(e) => handleEmployeeFormChange('gender', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Contact Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={employeeForm.contactNumber}
                      onChange={(e) => handleEmployeeFormChange('contactNumber', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Present Address <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={employeeForm.presentAddress}
                      onChange={(e) => handleEmployeeFormChange('presentAddress', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                      rows="2"
                    />
                  </div>
                  <div className="col-span-2">
                    <div className="flex items-center gap-2 mb-1">
                      <label className="block text-sm font-medium text-gray-700">
                        Permanent Address <span className="text-red-500">*</span>
                      </label>
                      <label className="flex items-center gap-1 text-sm text-gray-600">
                        <input
                          type="checkbox"
                          checked={sameAsPresent}
                          onChange={(e) => handleSameAsPresentChange(e.target.checked)}
                          className="rounded"
                        />
                        Same as present address
                      </label>
                    </div>
                    <textarea
                      value={employeeForm.permanentAddress}
                      onChange={(e) => handleEmployeeFormChange('permanentAddress', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                      rows="2"
                      disabled={sameAsPresent}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Personal Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={employeeForm.personalEmail}
                      onChange={(e) => handleEmployeeFormChange('personalEmail', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Education <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={employeeForm.education}
                      onChange={(e) => handleEmployeeFormChange('education', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                      placeholder="e.g., B.Tech CSE"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Blood Group <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={employeeForm.bloodGroup}
                      onChange={(e) => handleEmployeeFormChange('bloodGroup', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                    >
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Professional Details Section */}
              <div className="mb-6">
                <h4 className="text-md font-semibold text-gray-700 mb-4 border-b pb-2">
                  Professional Details
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Core Skills <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={employeeForm.coreSkills}
                      onChange={(e) => handleEmployeeFormChange('coreSkills', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                      rows="2"
                      placeholder="e.g., JavaScript, React, Node.js"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Primary Technology/Area <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={employeeForm.primaryTechnology}
                      onChange={(e) => handleEmployeeFormChange('primaryTechnology', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                      placeholder="e.g., Full Stack Development"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Experience (Years) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="50"
                        value={employeeForm.experienceYears}
                        onChange={(e) => handleEmployeeFormChange('experienceYears', parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 border rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Experience (Months) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="11"
                        value={employeeForm.experienceMonths}
                        onChange={(e) => handleEmployeeFormChange('experienceMonths', parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 border rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Employment Details Section */}
              <div className="mb-6">
                <h4 className="text-md font-semibold text-gray-700 mb-4 border-b pb-2">
                  Employment Details
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Role <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={employeeForm.role}
                      onChange={(e) => handleEmployeeFormChange('role', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                      placeholder="e.g., Senior Developer"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date of Joining <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={employeeForm.dateOfJoining}
                      onChange={(e) => handleEmployeeFormChange('dateOfJoining', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Designation <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={employeeForm.designation}
                      onChange={(e) => handleEmployeeFormChange('designation', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                      placeholder="e.g., Software Engineer II"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Department <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={employeeForm.department}
                      onChange={(e) => handleEmployeeFormChange('department', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                      placeholder="e.g., Engineering"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Company Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={employeeForm.companyEmail}
                      onChange={(e) => handleEmployeeFormChange('companyEmail', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reporting To
                    </label>
                    <select
                      value={employeeForm.reportingToId || ''}
                      onChange={(e) => handleEmployeeFormChange('reportingToId', e.target.value ? parseInt(e.target.value) : null)}
                      className="w-full px-3 py-2 border rounded-lg"
                    >
                      <option value="">None</option>
                      {employees
                        .filter(emp => !editingEmployee || emp.id !== editingEmployee.id)
                        .map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.firstName} {emp.lastName} ({emp.employeeId})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Through Other Partner
                    </label>
                    <input
                      type="text"
                      value={employeeForm.throughOtherPartner}
                      onChange={(e) => handleEmployeeFormChange('throughOtherPartner', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Employee Location <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={employeeForm.employeeLocation}
                      onChange={(e) => handleEmployeeFormChange('employeeLocation', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                      placeholder="e.g., Bangalore"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Region <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={employeeForm.region}
                      onChange={(e) => handleEmployeeFormChange('region', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                      placeholder="e.g., Asia Pacific"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Offshore <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={employeeForm.isOffshore.toString()}
                      onChange={(e) => handleEmployeeFormChange('isOffshore', e.target.value === 'true')}
                      className="w-full px-3 py-2 border rounded-lg"
                    >
                      <option value="false">No</option>
                      <option value="true">Yes</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Employment Status <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={employeeForm.isActive.toString()}
                      onChange={(e) => handleEmployeeFormChange('isActive', e.target.value === 'true')}
                      className="w-full px-3 py-2 border rounded-lg"
                    >
                      <option value="true">Active</option>
                      <option value="false">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t bg-gray-50 flex justify-end gap-3 sticky bottom-0">
              <button
                onClick={() => setShowEmployeeModal(false)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEmployee}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                {editingEmployee ? 'Save Changes' : 'Create Employee'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUI;
