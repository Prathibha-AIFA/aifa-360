import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { PublicClientApplication } from '@azure/msal-browser';
import { MsalProvider } from '@azure/msal-react';
import { ShieldOff } from 'lucide-react';
import { msalConfig } from './config/authConfig';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AdminProvider } from './contexts/AdminContext';

// Layouts
import AdminLayout from './components/layout/AdminLayout';
import ProjectsLayout from './pages/Projects/ProjectsLayout';

// Pages
import Login from './pages/Login/Login';
import Dashboard from './pages/Dashboard/Dashboard';
import EmployeesList from './pages/Employees/EmployeesList';
import EmployeeForm from './pages/EmployeeForm';
import MyProjectAllocations from './pages/MyAllocations/MyProjectAllocations';
import ResourceAllocation from './pages/ResourceAllocation/ResourceAllocation';
import FunctionalRoles from './pages/Roles/FunctionalRoles';
import OperationalRoles from './pages/Roles/OperationalRoles';
import UserAssignment from './pages/Roles/UserAssignment';
import Configuration from './pages/Configuration/Configuration';
import AuditLogs from './pages/AuditLogs/AuditLogs';
import SOWManagement from './pages/SOW/SOWManagement';
import Expenses from './pages/Expenses/Expenses';
import ProjectsList from './pages/Projects/ProjectsList';
import AddProject from './pages/Projects/AddProject';
import ProjectDetails from './pages/Projects/ProjectDetails';
import ProjectWorkflowManagement from './pages/Projects/ProjectWorkflowManagement';
import MyProfile from './pages/MySpace/MyProfile';
import MySkills from './pages/MySpace/MySkills';
import MyCertifications from './pages/MySpace/MyCertifications';
import MyDocuments from './pages/MySpace/MyDocuments';
import AccountSettings from './pages/AccountSettings/AccountSettings';
import CostCentres from './pages/costCentres/CostCentres';

// Initialize MSAL instance (singleton — created once on module load)
const msalInstance = new PublicClientApplication(msalConfig);

/**
 * Wrapper that gates all app routes behind authentication.
 * Shows Login page when unauthenticated, spinner during auth, or children when ready.
 */
const AccessDenied = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto">
          <ShieldOff className="w-8 h-8 text-red-600 dark:text-red-400" />
        </div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Access Denied</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">You do not have permission to view this page.</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 transition-colors"
        >
          Go to Dashboard
        </button>
      </div>
    </div>
  );
};

const PermissionGate = ({ requiredPermissions, children }) => {
  const { canAccess } = useAuth();
  return canAccess(requiredPermissions) ? children : <AccessDenied />;
};

const ProtectedRoutes = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center space-y-4">
          <div className="animate-spin h-8 w-8 border-4 border-gray-300 border-t-blue-500 rounded-full mx-auto" />
          <p className="text-sm text-gray-500 dark:text-gray-400">Authenticating...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return children;
};

const App = () => {
  return (
    <MsalProvider instance={msalInstance}>
      <BrowserRouter>
        <ThemeProvider>
          <AuthProvider>
            <ProtectedRoutes>
              <AdminProvider>
              <Routes>
                {/* Admin Routes */}
                <Route element={<AdminLayout />}>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/costCentres" element={<CostCentres/>} />
                  <Route path="/employees" element={<PermissionGate requiredPermissions={['EMPLOYEE_VIEW']}><EmployeesList /></PermissionGate>} />
                  <Route path="/employees/add" element={<PermissionGate requiredPermissions={['EMPLOYEE_CREATE']}><EmployeeForm /></PermissionGate>} />
                  <Route path="/employees/:id/:mode" element={<PermissionGate requiredPermissions={['EMPLOYEE_VIEW']}><EmployeeForm /></PermissionGate>} />
                  <Route path="/my-allocations" element={<PermissionGate requiredPermissions={['MY_ALLOCATION_VIEW']}><MyProjectAllocations /></PermissionGate>} />
                  <Route path="/my-profile" element={<PermissionGate requiredPermissions={['MY_PROFILE_VIEW']}><MyProfile /></PermissionGate>} />
                  <Route path="/my-skills" element={<PermissionGate requiredPermissions={['MY_SKILLS_MANAGE']}><MySkills /></PermissionGate>} />
                  <Route path="/my-certifications" element={<PermissionGate requiredPermissions={['MY_CERTIFICATIONS_MANAGE']}><MyCertifications /></PermissionGate>} />
                  <Route path="/my-documents" element={<PermissionGate requiredPermissions={['MY_DOCUMENTS_MANAGE']}><MyDocuments /></PermissionGate>} />
                  <Route path="/resource-allocation" element={<PermissionGate requiredPermissions={['RESOURCE_VIEW']}><ResourceAllocation /></PermissionGate>} />
                  <Route path="/roles/functional" element={<PermissionGate requiredPermissions={['ROLE_MANAGE']}><FunctionalRoles /></PermissionGate>} />
                  <Route path="/roles/operational" element={<PermissionGate requiredPermissions={['ROLE_MANAGE']}><OperationalRoles /></PermissionGate>} />
                  <Route path="/roles/users" element={<PermissionGate requiredPermissions={['USER_MANAGE']}><UserAssignment /></PermissionGate>} />
                  <Route path="/configuration" element={<PermissionGate requiredPermissions={['CONFIG_VIEW']}><Configuration /></PermissionGate>} />
                  <Route path="/audit-logs" element={<PermissionGate requiredPermissions={['AUDIT_VIEW']}><AuditLogs /></PermissionGate>} />
                  <Route path="/account-settings" element={<AccountSettings />} />
                </Route>

                {/* Projects Routes (separate layout) */}
                <Route path="/projects" element={<ProjectsLayout />}>
                  <Route index element={<PermissionGate requiredPermissions={['PROJECT_VIEW']}><ProjectsList /></PermissionGate>} />
                  <Route path="new" element={<PermissionGate requiredPermissions={['PROJECT_CREATE']}><AddProject /></PermissionGate>} />
                  <Route path=":id/workflow" element={<PermissionGate requiredPermissions={['WORKFLOW_VIEW']}><ProjectWorkflowManagement /></PermissionGate>} />
                  <Route path=":id/:mode" element={<PermissionGate requiredPermissions={['PROJECT_VIEW']}><ProjectDetails /></PermissionGate>} />
                </Route>

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
              </AdminProvider>
            </ProtectedRoutes>
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </MsalProvider>
  );
};

export default App;
