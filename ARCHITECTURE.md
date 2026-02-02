# Repository Architecture Context

> Quick-reference for all future work on this repo. No need to re-explain the codebase.

> **AI Maintenance Rule:** Whenever a code change alters behavior described in this file (e.g., new modules, changed patterns, modified UI behavior, new entities, new endpoints, updated key patterns), update the relevant section **in-place** to reflect the current state. Do not add a change log — git history serves that purpose. This file must always represent the live architecture.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend Framework | NestJS 10.3 (TypeScript) |
| Frontend Framework | React 18 (JSX) + Vite 5 |
| ORM | TypeORM 0.3.6 |
| Database | SQLite (default) / PostgreSQL (optional) |
| Auth | Azure AD SSO via MSAL + JWT |
| Styling | Tailwind CSS 3.3 (dark mode via `class` strategy) |
| Charts | Recharts 3.7 |
| Icons | Lucide React |
| Import/Export | jsPDF + xlsx (Excel import for bulk employee creation) |
| Security | Helmet, Rate Limiting, CORS, PII Masking |

---

## Directory Structure

```
roles_module/
├── src/                              # NestJS backend
│   ├── main.ts                       # Bootstrap (port 3000)
│   ├── app.module.ts                 # Root module, DB config
│   ├── performance.middleware.ts
│   ├── common/
│   │   ├── dto/                      # Request validation DTOs
│   │   └── entities/                 # TypeORM entity definitions
│   └── modules/
│       ├── auth/                     # Azure AD auth, JWT guard, role mapping
│       ├── roles/                    # Domains, permissions, functional/operational roles, users
│       ├── employees/                # Employee CRUD + file uploads + bulk Excel import
│       ├── projects/                 # Project CRUD
│       ├── resource-allocations/     # Employee-to-project assignments
│       ├── workflow/                 # State machine workflows
│       │   └── definitions/          # project-intake, resource-intake
│       ├── audit/                    # Audit logging, export, PII masking
│       ├── master-data/              # Dropdown/reference data (categories + values)
│       └── my-profile/               # Employee self-service
├── frontend/
│   ├── src/
│   │   ├── main.jsx                  # React entry point
│   │   ├── App.jsx                   # Root routing + providers
│   │   ├── config/authConfig.js      # MSAL Azure AD config
│   │   ├── constants/                # api.js, menuItems.js, colors.js, mySpaceConfig.js
│   │   ├── contexts/                 # AuthContext, AdminContext, ThemeContext
│   │   ├── hooks/                    # useAuditLogs, useMasterData
│   │   ├── utils/                    # api.js, authFetch.js, helpers.js, export utils, employeeImportExport.js, masterDataApi.js, myProfileApi.js, projectsApi.js, resourceAllocationApi.js
│   │   ├── components/
│   │   │   ├── layout/               # AdminLayout, AppHeader, Sidebar, MainContent
│   │   │   ├── common/               # Alert, Avatar, Badge, Filter, Input, Loading, Modal, Pagination, Table, ThemeToggle
│   │   │   ├── EntityAuditTrail      # Reusable entity audit history component (used on detail/edit pages)
│   │   │   ├── AuditLogsGrid         # Audit logs table with filtering, sorting, export
│   │   │   ├── AuditLogDetailsModal  # Detailed audit log view with diff
│   │   │   ├── EmployeesGrid         # Employee table with allocation data
│   │   │   ├── ImportEmployeesModal  # Excel bulk import wizard (upload, preview, validate, save)
│   │   │   └── workflow/             # WorkflowPanel, ResourceIntake, InternalAllocation, ProjectLevelInternalAllocation, AllocatedResourcesSummary
│   │   └── pages/
│   │       ├── Login/
│   │       ├── Dashboard/            # Executive dashboard with charts
│   │       ├── Employees/            # List + Form
│   │       ├── Projects/             # List, Add, Details, Workflow
│   │       ├── ResourceAllocation/   # Management + NewAllocationModal + AllocationFormModal + DetailsModal
│   │       ├── Roles/                # Functional, Operational, UserAssignment
│   │       ├── MySpace/              # Profile, Skills, Certifications, Documents
│   │       ├── MyAllocations/
│   │       ├── AuditLogs/
│   │       ├── Configuration/
│   │       ├── AccountSettings/      # Theme, dev tools (permission toggle, role simulator)
│   │       ├── Reports/              # Placeholder
│   │       ├── SOW/
│   │       └── Expenses/
│   ├── vite.config.js                # Dev proxy /api → :3000, build → dist/public
│   └── tailwind.config.js
├── uploads/                          # User-uploaded files (photos, resumes)
├── dist/                             # Compiled output (backend + frontend)
├── .env                              # Environment config
├── docker-compose.yml
├── scripts/
│   ├── seed-runner.ts                # Entry point: DB init + runs seed (+ optional --sample)
│   ├── seed.ts                       # Core seed: domains, permissions, roles, admin user
│   ├── seed-master-data.ts           # Master data categories + values (dropdowns)
│   └── seed-sample-data.ts           # Demo data (users, employees, projects, allocations)
└── tests/                            # Stress tests
```

---

## Backend Module Pattern

Every feature follows: **Module → Controller → Service → Entity → DTO**

| Module | Controller Prefix | Key Entities |
|--------|------------------|-------------|
| auth | `/api/auth` | User |
| roles | `/api/roles` | ApprovalDomain, Permission, FunctionalRole, OperationalRole, User |
| employees | `/api/employees` | Employee, EmployeeSkill, EmployeeCertification, EmployeeDocument |
| projects | `/api/roles/projects` | Project |
| resource-allocations | `/api/resource-allocations` | ResourceAllocation |
| workflow | `/api/workflow` | WorkflowInstance, WorkflowTransition |
| audit | `/api/audit` | AuditLog |
| master-data | `/api/master-data` | MasterDataCategory, MasterDataValue |
| my-profile | `/api/my-profile` | Employee (self-service) |

---

## Key Entities (Data Model)

### Auth & RBAC
- **ApprovalDomain** — Business domains (Finance, HR, Project, Resource)
- **Permission** — Granular rights; `isApproval` flag separates approval vs operational
- **FunctionalRole** — System-defined, maps to approval domains (e.g., FINANCE_HEAD, PMO). Assigned via Azure AD app roles on login — not editable in the UI.
- **OperationalRole** — User-created, holds non-approval permissions only
- **User** — Has one functional role (read-only, from Azure AD) + many operational roles (assignable in UI); linked to Employee via `employeeId`

### HR & Resources
- **Employee** — Full HR record; self-referential `reportingToId`; file uploads (photo, resume)
- **EmployeeSkill / EmployeeCertification / EmployeeDocument** — Employee sub-entities
- **ResourceAllocation** — Links Employee ↔ Project with dates, percentage, role
- **Project** — Business project with status, budget, technologies, team size

### Workflows
- **WorkflowInstance** — State machine; types: `project-intake`, `resource-intake`; supports parent-child nesting
- **WorkflowTransition** — Audit trail of state changes with actor, comments

### Reference Data
- **MasterDataCategory / MasterDataValue** — Configurable dropdowns (designation, department, etc.)
- **AuditLog** — Tracks all mutations with old/new values, changed fields, PII masking

---

## Frontend Architecture

### State Management (Context API, no Redux)

| Context | State | Key Methods |
|---------|-------|------------|
| **AuthContext** | `currentUser`, `permissions`, `isAuthenticated` | `login()`, `logout()`, `hasPermission()`, `hasAnyPermission()` |
| **AdminContext** | `domains`, `permissions`, `functionalRoles`, `operationalRoles`, `users` | `reload()` |
| **ThemeContext** | `themeMode` ('light'/'dark'/'system'), `appliedTheme` | `setTheme()` |

### Component Hierarchy

```
App → MsalProvider → BrowserRouter → ThemeProvider → AuthProvider
  └── ProtectedRoutes (auth guard)
        ├── AdminLayout (AppHeader + Sidebar + Outlet)
        │     └── [Dashboard, Employees, Roles, AuditLogs, MySpace, Config, ResourceAllocation, AccountSettings]
        └── ProjectsLayout
              └── [ProjectsList, ProjectDetails, AddProject, ProjectWorkflowManagement]
```

### Frontend Routing

| Path | Page | Notes |
|------|------|-------|
| `/login` | Login | Public, Azure AD |
| `/dashboard` | Dashboard | Charts, KPIs |
| `/employees` | EmployeesList | CRUD |
| `/employees/add` | EmployeeForm | Create |
| `/employees/:id/:mode` | EmployeeForm | View/Edit |
| `/projects` | ProjectsList | |
| `/projects/new` | AddProject | |
| `/projects/:id/:mode` | ProjectDetails | View/Edit |
| `/projects/:id/workflow` | ProjectWorkflowManagement | |
| `/resource-allocation` | ResourceAllocation | |
| `/roles/functional` | FunctionalRoles | Read-only |
| `/roles/operational` | OperationalRoles | CRUD |
| `/roles/users` | UserAssignment | Operational roles only; functional role shown read-only |
| `/audit-logs` | AuditLogs | Filter + Export |
| `/configuration` | Configuration | Master data |
| `/my-profile/*` | MyProfile, MySkills, MyCertifications, MyDocuments | Self-service |
| `/my-allocations` | MyProjectAllocations | |
| `/account-settings` | AccountSettings | Theme, dev tools (permission toggle, role simulator for SYSTEM_ADMIN) |

---

## API Endpoints

### Auth
- `GET /api/auth/me` — Current user profile + permissions
- `POST /api/auth/logout` — Logout event

### Roles
- `GET /api/roles/domains` — All approval domains
- `GET /api/roles/permissions` — All permissions
- `GET /api/roles/permissions/non-approval` — Non-approval permissions only (for operational roles)
- `GET|POST|PUT|DELETE /api/roles/operational[/:id]` — Operational role CRUD
- `GET /api/roles/functional[/:code]` — Functional roles (read-only, synced from Azure AD)
- `GET /api/roles/functional/:code/users` — Users assigned to a functional role
- `GET|POST /api/roles/users[/:id]` — User management
- `PUT /api/roles/users/:id/roles` — Update user operational roles (functional roles are read-only from Azure AD)
- `POST|DELETE /api/roles/users/:userId/operational-roles/:roleId` — Add/remove operational role

### Employees
- `GET|POST /api/employees` — List / Create
- `POST /api/employees/bulk` — Bulk import (validates all rows via DTO + master-data + uniqueness; atomic save)
- `GET|PUT|DELETE /api/employees/:id` — Read / Update / Delete
- `POST /api/employees/:id/photo` — Upload photo
- `POST /api/employees/:id/resume` — Upload resume

### Projects
- `GET /api/roles/projects` — List all projects
- `POST /api/roles/projects` — Create project
- `GET /api/roles/projects/next-id` — Generate next project ID (format: `ALP-YYYYMM-NNN`)
- `GET|PUT|DELETE /api/roles/projects/:id` — Read / Update / Delete

### Workflow
- `POST /api/workflow` — Create instance
- `GET /api/workflow/:id` — Get instance
- `GET /api/workflow/project/:projectId` — By project
- `POST /api/workflow/:id/transition` — Execute transition
- `GET /api/workflow/:id/available-actions` — Valid actions
- `POST /api/workflow/resource-intake` — Create resource intake

### Resource Allocations
- `GET|POST /api/resource-allocations` — List / Create single allocation
- `POST /api/resource-allocations/bulk` — Bulk create multiple allocations (validates each for overlap)
- `GET|PUT|DELETE /api/resource-allocations/:id` — CRUD
- `PUT /api/resource-allocations/:id/deactivate` — Soft delete (set isActive=false)
- `GET /api/resource-allocations/available` — All employees with < 100% allocation (returns employee + currentAllocation + availableCapacity, sorted by capacity desc)
- `GET /api/resource-allocations/bench` — Fully bench employees (0% allocation)
- `GET /api/resource-allocations/bench/search` — Search bench with criteria (role, skills, dates, technology)
- `GET /api/resource-allocations/bench/count` — Count of available bench resources
- `GET /api/resource-allocations/employee/:empId` — By employee
- `GET /api/resource-allocations/employee/:empId/summary` — Employee allocation summary (current %, capacity, status)
- `GET /api/resource-allocations/project/:projId` — By project
- `GET /api/resource-allocations/statistics` — Utilization stats (bench, partial, fully allocated counts)
- `GET /api/resource-allocations/statistics/trend` — Monthly trend data
- `POST /api/resource-allocations/check-overlap` — Validate allocation won't exceed 100%

### Audit
- `GET /api/audit` — Query with filters (date, user, entity)
- `POST /api/audit/export` — Export (JSON, CSV, PDF)
- `GET /api/audit/stats` — Audit statistics
- `GET /api/audit/users` — Unique users for filter dropdown
- `GET /api/audit/entity-types` — Entity types for filter dropdown
- `GET /api/audit/entity/:type/:entityId` — Entity audit trail

### Master Data
- `GET|POST /api/master-data/categories` — Categories
- `GET|PUT|DELETE /api/master-data/categories/:code` — Category CRUD
- `GET /api/master-data/values/:code` — Values by category

### My Profile
- `GET|PUT /api/my-profile` — Profile
- `GET|POST /api/my-profile/skills` — Skills
- `GET|POST /api/my-profile/certifications` — Certifications
- `GET|POST /api/my-profile/documents` — Documents

---

## Cross-Cutting Concerns

| Concern | Implementation |
|---------|---------------|
| **Authentication** | `AzureAdGuard` (global) — validates JWT from Azure AD; `@Public()` to skip |
| **Audit Logging** | `EnhancedAuditInterceptor` — auto-logs POST/PUT/PATCH/DELETE with old/new diff |
| **PII Masking** | `pii-mask.util.ts` — masks email, DOB, phone in audit logs |
| **Validation** | Global `ValidationPipe` with class-validator DTOs |
| **Rate Limiting** | express-rate-limit (100 req / 15 min) |
| **Security Headers** | Helmet middleware |
| **Compression** | gzip via compression middleware |
| **CORS** | Configurable origins via `.env` |

---

## Key Patterns

- **NestJS Modules** — Feature encapsulation (controller + service + entities)
- **Repository Pattern** — TypeORM repositories for data access
- **Guard Pattern** — AzureAdGuard for route protection
- **Interceptor Pattern** — EnhancedAuditInterceptor for audit logging
- **State Machine** — Workflow definitions with conditions and transitions
- **Context API** — React state management (Auth, Admin, Theme)
- **Custom Hooks** — useAuditLogs, useMasterData
- **Soft Delete** — `isActive` flag on all major entities
- **Compound Layout** — AdminLayout wraps all protected routes
- **Bulk Import** — Excel template download + upload → frontend parse → backend validate + atomic save (employees)
- **Auto-Generated IDs (Hybrid)** — Project IDs are auto-generated server-side using format `ALP-YYYYMM-NNN` (e.g., `ALP-202602-001`). The prefix and sequence padding are centralized in `src/common/constants/id-format.constants.ts` for easy modification. The sequence resets monthly. In the Add Project UI, the prefix (`ALP-YYYYMM-`) is displayed as a fixed, non-editable label and only the 3-digit sequence number is editable (digits only, zero-padded on submit). Uniqueness is enforced at both service and database level.
- **Employee ID Prefix** — All employee IDs must start with `AL` (AIFA Labs). In the Add/Edit Employee UI, `AL` is displayed as a fixed, non-editable prefix label and the user enters only the suffix (e.g., typing `001` produces `AL001`). Backend DTOs enforce the prefix via `@Matches(/^AL/)`. During bulk Excel import, the `AL` prefix is auto-prepended if missing.
- **Permission-Based Screen Gating** — Each menu item in `menuItems.js` has a `requiredPermissions` array. Sidebar (`Sidebar.jsx`) filters items via `canAccess()` from AuthContext. Routes in `App.jsx` are wrapped with `PermissionGate` which shows an Access Denied page for unauthorized access. A master toggle (`accessControlEnabled`, persisted in `localStorage`) lets developers disable enforcement for testing. SYSTEM_ADMIN users get a Role Simulator in the Settings dropdown to test different role combinations without changing actual assignments.

---

## Build & Run

```bash
# Backend
npm install            # Install backend deps
npm run start:dev      # Dev mode (hot reload)
npm run build          # Compile to dist/

# Frontend
cd frontend
npm install
npm run dev            # Dev server on :5173 (proxies /api → :3000)
npm run build          # Build to ../dist/public

# Production
npm run build          # Backend + Frontend
npm run start:prod     # Serve from dist/
```

---

## Database Seeding & Bootstrap

The seed system is designed so a fresh database can be fully bootstrapped with a single command. Schema creation is handled by TypeORM's `synchronize: true` (enabled automatically by the seed runner), so no migrations are needed.

### Running the Seed

```bash
# Core seed only (reference data + admin user) — use for production/staging
npx ts-node scripts/seed-runner.ts

# Core seed + sample demo data (users, employees, projects, allocations) — use for dev/demo
npx ts-node scripts/seed-runner.ts --sample
```

### What the Seed Creates

| Step | File | Data |
|------|------|------|
| 1. Schema | seed-runner.ts | All 16 tables created via `synchronize: true` (all entities registered) |
| 2. Approval Domains | seed.ts | 5 domains: FINANCE, HR, PROJECT, RESOURCE, ADMIN |
| 3. Permissions | seed.ts | 32 permissions across all domains (with `isApproval` flags) |
| 4. Functional Roles | seed.ts | 8 system-defined roles (FINANCE_HEAD, HR_HEAD, CEO_MD, SYSTEM_ADMIN, etc.) |
| 5. Operational Roles | seed.ts | 4 defaults: Base Employee, Project Viewer, Team Lead, Report Analyst |
| 6. Default Admin User | seed.ts | SYSTEM_ADMIN user (email from `ADMIN_EMAIL` env var, default: `admin@aifalabs.com`) |
| 7. Master Data | seed-master-data.ts | 16 categories with ~200+ values (departments, designations, technologies, statuses, currencies, etc.) |
| 8. Sample Data (optional) | seed-sample-data.ts | 3 users, 10 employees, 10 projects, 10 resource allocations (only with `--sample` flag) |

### Idempotency

All seed operations check for existing records before inserting. The seed is safe to run multiple times — it will only add missing data and never duplicate or overwrite existing records. The Base Employee role is additively updated if new self-service permissions are added.

### Production Notes

- **No migrations exist** — the project relies on TypeORM `synchronize`. For production, set `DB_SYNCHRONIZE=false` in `.env` and run the seed runner once (which has its own `synchronize: true`) to create tables and seed data.
- The default admin user allows initial login before Azure AD provisions real users. After Azure AD is configured, the admin user's `azureAdOid` should be set to link it to a real Azure AD account.

---

## Environment Variables (.env)

| Variable | Purpose |
|----------|---------|
| `DB_TYPE` | `sqlite` or `postgres` |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | DB connection |
| `DB_SYNCHRONIZE` | Auto-sync schema (dev only) |
| `AZURE_AD_TENANT_ID`, `AZURE_AD_CLIENT_ID` | Azure AD config |
| `PORT` | Server port (default 3000) |
| `CORS_ORIGINS` | Allowed origins |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX` | Rate limiting |
| `BODY_SIZE_LIMIT` | Max request body size |
| `ADMIN_EMAIL` | Default admin user email for seed (default: `admin@aifalabs.com`) |
| `ADMIN_NAME` | Default admin user display name for seed (default: `System Admin`) |
