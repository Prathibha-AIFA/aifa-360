/**
 * Menu Configuration Constants
 */

import { Lock, Settings, Users, LayoutDashboard, FolderKanban, FileText, Clock, Calendar, TrendingUp, UserCircle, Zap, Award, Building2 } from 'lucide-react';

// Role & Access Management submenu tabs
export const roleTabs = [
  { id: 'functional', name: 'Functional Roles', icon: Lock, locked: true, requiredPermissions: ['ROLE_MANAGE'] },
  { id: 'operational', name: 'Operational Roles', icon: Settings, locked: false, requiredPermissions: ['ROLE_MANAGE'] },
  { id: 'users', name: 'User Assignment', icon: Users, locked: false, requiredPermissions: ['USER_MANAGE'] },
];

// My Space submenu tabs (employee self-service)
export const mySpaceTabs = [
  { id: 'my-profile', name: 'My Profile', icon: UserCircle, locked: false, requiredPermissions: ['MY_PROFILE_VIEW'] },
  { id: 'my-allocations', name: 'My Allocations', icon: Calendar, locked: false, requiredPermissions: ['MY_ALLOCATION_VIEW'] },
  { id: 'my-skills', name: 'My Skills', icon: Zap, locked: false, requiredPermissions: ['MY_SKILLS_MANAGE'] },
  { id: 'my-certifications', name: 'Certifications', icon: Award, locked: false, requiredPermissions: ['MY_CERTIFICATIONS_MANAGE'] },
  { id: 'my-documents', name: 'My Documents', icon: FileText, locked: false, requiredPermissions: ['MY_DOCUMENTS_MANAGE'] },
];

// Top-level menu items
export const topLevelMenuItems = [
  { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard, locked: false, requiredPermissions: [] },
  { id: 'employees', name: 'Employees', icon: Users, locked: false, requiredPermissions: ['EMPLOYEE_VIEW'] },
  { id: 'projects', name: 'Projects', icon: FolderKanban, locked: false, requiredPermissions: ['PROJECT_VIEW'] },
  { id: 'resource-allocation', name: 'Resource Allocation', icon: TrendingUp, locked: false, requiredPermissions: ['RESOURCE_VIEW'] },
  { id: 'configuration', name: 'Configuration', icon: Settings, locked: false, requiredPermissions: ['CONFIG_VIEW'] },
  { id: 'audit-logs', name: 'Audit Logs', icon: Clock, locked: false, requiredPermissions: ['AUDIT_VIEW'] },
  {id:'cost-centres', name:'Cost-Centres', icon:Building2, locked: false }
];
