/**
 * Helper Utility Functions
 */

export const getPermissionName = (code, permissions) =>
  permissions.find(p => p.code === code)?.name || code;

export const getOperationalRoleName = (id, operationalRoles) =>
  operationalRoles.find(r => r.id == id)?.name || `Role ${id}`; // Use == for type coercion

export const getUserOperationalRoles = (user, operationalRoles) =>
  (user.operationalRoleIds || []).map(id => operationalRoles.find(r => r.id == id)).filter(Boolean); // Use == for type coercion

export const getAvailableRolesForUser = (user, operationalRoles) =>
  operationalRoles.filter(r => r.isActive && !(user.operationalRoleIds || []).map(Number).includes(r.id)); // Convert to numbers
