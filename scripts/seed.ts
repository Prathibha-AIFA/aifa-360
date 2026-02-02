import { DataSource } from 'typeorm';
import { ApprovalDomain, Permission, FunctionalRole, OperationalRole, User } from '../src/common/entities';
import { seedMasterData } from './seed-master-data';

export async function seedDatabase(dataSource: DataSource) {
  const domainRepo = dataSource.getRepository(ApprovalDomain);
  const permissionRepo = dataSource.getRepository(Permission);
  const functionalRoleRepo = dataSource.getRepository(FunctionalRole);
  const operationalRoleRepo = dataSource.getRepository(OperationalRole);

  // Seed Approval Domains
  const domains = [
    { code: 'FINANCE', name: 'Finance & Billing' },
    { code: 'HR', name: 'Human Resources' },
    { code: 'PROJECT', name: 'Project Management' },
    { code: 'RESOURCE', name: 'Resource Management' },
    { code: 'ADMIN', name: 'System Administration' },
  ];

  for (const domain of domains) {
    const exists = await domainRepo.findOne({ where: { code: domain.code } });
    if (!exists) await domainRepo.save(domainRepo.create(domain));
  }

  // Seed Permissions
  const permissions = [
    // PROJECT domain
    { code: 'PROJECT_VIEW', name: 'View Projects', domainCode: 'PROJECT', isApproval: false },
    { code: 'PROJECT_CREATE', name: 'Create Projects', domainCode: 'PROJECT', isApproval: false },
    { code: 'PROJECT_EDIT', name: 'Edit Projects', domainCode: 'PROJECT', isApproval: false },
    { code: 'PROJECT_APPROVE', name: 'Approve Projects', domainCode: 'PROJECT', isApproval: true },
    { code: 'TIMESHEET_SUBMIT', name: 'Submit Timesheet', domainCode: 'PROJECT', isApproval: false },
    { code: 'TIMESHEET_APPROVE', name: 'Approve Timesheet', domainCode: 'PROJECT', isApproval: true },
    { code: 'WORKFLOW_VIEW', name: 'View Workflows', domainCode: 'PROJECT', isApproval: false },
    { code: 'WORKFLOW_MANAGE', name: 'Manage Workflows', domainCode: 'PROJECT', isApproval: false },
    { code: 'REPORTS_VIEW', name: 'View Reports', domainCode: 'PROJECT', isApproval: false },

    // RESOURCE domain
    { code: 'RESOURCE_VIEW', name: 'View Resources', domainCode: 'RESOURCE', isApproval: false },
    { code: 'RESOURCE_ALLOCATE', name: 'Allocate Resources', domainCode: 'RESOURCE', isApproval: false },
    { code: 'RESOURCE_APPROVE', name: 'Approve Resource Allocation', domainCode: 'RESOURCE', isApproval: true },

    // HR domain
    { code: 'EMPLOYEE_VIEW', name: 'View Employees', domainCode: 'HR', isApproval: false },
    { code: 'EMPLOYEE_CREATE', name: 'Create Employees', domainCode: 'HR', isApproval: false },
    { code: 'EMPLOYEE_EDIT', name: 'Edit Employees', domainCode: 'HR', isApproval: false },
    { code: 'MY_PROFILE_VIEW', name: 'View Own Profile', domainCode: 'HR', isApproval: false },
    { code: 'MY_PROFILE_EDIT', name: 'Edit Own Profile', domainCode: 'HR', isApproval: false },
    { code: 'MY_ALLOCATION_VIEW', name: 'View Own Allocations', domainCode: 'HR', isApproval: false },
    { code: 'MY_SKILLS_MANAGE', name: 'Manage Own Skills', domainCode: 'HR', isApproval: false },
    { code: 'MY_DOCUMENTS_MANAGE', name: 'Manage Own Documents', domainCode: 'HR', isApproval: false },
    { code: 'MY_CERTIFICATIONS_MANAGE', name: 'Manage Own Certifications', domainCode: 'HR', isApproval: false },
    { code: 'LEAVE_APPLY', name: 'Apply Leave', domainCode: 'HR', isApproval: false },
    { code: 'LEAVE_APPROVE', name: 'Approve Leave', domainCode: 'HR', isApproval: true },

    // FINANCE domain
    { code: 'INVOICE_VIEW', name: 'View Invoices', domainCode: 'FINANCE', isApproval: false },
    { code: 'INVOICE_APPROVE', name: 'Approve Invoices', domainCode: 'FINANCE', isApproval: true },
    { code: 'EXPENSE_SUBMIT', name: 'Submit Expenses', domainCode: 'FINANCE', isApproval: false },
    { code: 'EXPENSE_APPROVE', name: 'Approve Expenses', domainCode: 'FINANCE', isApproval: true },

    // ADMIN domain
    { code: 'CONFIG_VIEW', name: 'View Configuration', domainCode: 'ADMIN', isApproval: false },
    { code: 'CONFIG_MANAGE', name: 'Manage Configuration', domainCode: 'ADMIN', isApproval: false },
    { code: 'AUDIT_VIEW', name: 'View Audit Logs', domainCode: 'ADMIN', isApproval: false },
    { code: 'USER_MANAGE', name: 'Manage Users', domainCode: 'ADMIN', isApproval: false },
    { code: 'ROLE_MANAGE', name: 'Manage Roles', domainCode: 'ADMIN', isApproval: false },
  ];

  for (const perm of permissions) {
    const exists = await permissionRepo.findOne({ where: { code: perm.code } });
    if (!exists) await permissionRepo.save(permissionRepo.create(perm));
  }

  // Seed Functional Roles (system-defined, non-editable)
  // These codes must match the values in role-mapping.config.ts
  const functionalRoles = [
    { code: 'FINANCE_HEAD', name: 'Finance Approver', domainCodes: ['FINANCE'] },
    { code: 'HR_HEAD', name: 'HR Approver', domainCodes: ['HR'] },
    { code: 'GLOBAL_DELIVERY_HEAD', name: 'Global Delivery Head', domainCodes: ['PROJECT', 'RESOURCE'] },
    { code: 'BUSINESS_OWNER', name: 'Business Owner', domainCodes: ['PROJECT', 'FINANCE'] },
    { code: 'PROJECT_MANAGER', name: 'Project Manager', domainCodes: ['PROJECT'] },
    { code: 'RESOURCE_MANAGER', name: 'Resource Manager', domainCodes: ['RESOURCE'] },
    { code: 'CEO_MD', name: 'CEO / Managing Director', domainCodes: ['FINANCE', 'HR', 'PROJECT', 'RESOURCE', 'ADMIN'] },
    { code: 'SYSTEM_ADMIN', name: 'System Administrator', domainCodes: ['ADMIN'] },
  ];

  for (const role of functionalRoles) {
    const exists = await functionalRoleRepo.findOne({ where: { code: role.code } });
    if (!exists) await functionalRoleRepo.save(functionalRoleRepo.create(role));
  }

  // Seed default Operational Roles
  // "Base Employee" is auto-assigned to every new user on first login
  const operationalRoles = [
    { name: 'Base Employee', permissionCodes: ['PROJECT_VIEW', 'MY_PROFILE_VIEW', 'MY_PROFILE_EDIT', 'MY_ALLOCATION_VIEW', 'MY_SKILLS_MANAGE', 'MY_DOCUMENTS_MANAGE', 'MY_CERTIFICATIONS_MANAGE', 'TIMESHEET_SUBMIT', 'LEAVE_APPLY', 'EXPENSE_SUBMIT'] },
    { name: 'Project Viewer', permissionCodes: ['PROJECT_VIEW', 'RESOURCE_VIEW'] },
    { name: 'Team Lead', permissionCodes: ['PROJECT_VIEW', 'PROJECT_CREATE', 'RESOURCE_VIEW', 'TIMESHEET_SUBMIT'] },
    { name: 'Report Analyst', permissionCodes: ['PROJECT_VIEW', 'REPORTS_VIEW', 'INVOICE_VIEW'] },
  ];

  for (const role of operationalRoles) {
    const exists = await operationalRoleRepo.findOne({ where: { name: role.name } });
    if (!exists) await operationalRoleRepo.save(operationalRoleRepo.create(role));
  }

  // Ensure Base Employee role has the latest permissions (additive only)
  const baseEmployee = await operationalRoleRepo.findOne({ where: { name: 'Base Employee' } });
  if (baseEmployee) {
    const requiredPermissions = [
      'MY_PROFILE_EDIT', 'MY_SKILLS_MANAGE', 'MY_DOCUMENTS_MANAGE', 'MY_CERTIFICATIONS_MANAGE',
    ];
    const current = baseEmployee.permissionCodes || [];
    const merged = [...new Set([...current, ...requiredPermissions])];
    if (merged.length !== current.length) {
      baseEmployee.permissionCodes = merged;
      await operationalRoleRepo.save(baseEmployee);
      console.log('Updated Base Employee role with new self-service permissions');
    }
  }

  // Seed default admin user (bootstrap access for a fresh system)
  const userRepo = dataSource.getRepository(User);
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@aifalabs.com';
  const existingAdmin = await userRepo.findOne({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const baseEmployeeRole = await operationalRoleRepo.findOne({ where: { name: 'Base Employee' } });
    await userRepo.save(userRepo.create({
      name: process.env.ADMIN_NAME || 'System Admin',
      email: adminEmail,
      functionalRoleCode: 'SYSTEM_ADMIN',
      operationalRoleIds: baseEmployeeRole ? [baseEmployeeRole.id] : [],
      isActive: true,
    }));
    console.log(`Default admin user created: ${adminEmail}`);
  }

  // Seed master data (dropdowns, enums, etc.)
  await seedMasterData(dataSource);

  console.log('Database seeded successfully!');
}
