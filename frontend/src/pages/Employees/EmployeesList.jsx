import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import EmployeesGrid from '@/components/EmployeesGrid';
import ImportEmployeesModal from '@/components/ImportEmployeesModal';
import { authFetch } from '@/utils/authFetch';
import EntityAuditTrail from '@/components/EntityAuditTrail';

/**
 * EmployeesList Component
 * Handles all employee-related operations including CRUD functionality
 */
const EmployeesList = () => {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showImportModal, setShowImportModal] = useState(false);

  // Load employees on mount
  useEffect(() => {
    loadEmployees();
  }, []);

  const loadEmployees = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await authFetch('/api/employees');
      const data = await response.json();
      setEmployees(data);
    } catch (err) {
      setError('Failed to load employees. Please try again.');
      console.error('Error loading employees:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddEmployee = () => {
    navigate('/employees/add');
  };

  const handleOpenEditEmployee = (employee) => {
    navigate(`/employees/${employee.id}/edit`);
  };

  const handleOpenViewEmployee = (employee) => {
    navigate(`/employees/${employee.id}/view`);
  };

  const handleDeleteEmployee = async (id) => {
    if (!confirm('Are you sure you want to delete this employee?')) return;
    try {
      await authFetch(`/api/employees/${id}`, { method: 'DELETE' });
      loadEmployees();
    } catch (err) {
      alert('Failed to delete employee');
      console.error('Error deleting employee:', err);
    }
  };

  const handleImport = () => {
    setShowImportModal(true);
  };

  const handleImportSuccess = () => {
    setShowImportModal(false);
    loadEmployees();
  };

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 rounded-lg p-4">
        <p className="text-red-800 dark:text-red-300">{error}</p>
        <button
          onClick={loadEmployees}
          className="mt-2 text-sm text-red-600 dark:text-red-400 hover:underline"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <>
      <EmployeesGrid
        employees={employees}
        loading={loading}
        onAdd={handleOpenAddEmployee}
        onEdit={handleOpenEditEmployee}
        onView={handleOpenViewEmployee}
        onDelete={handleDeleteEmployee}
        onImport={handleImport}
      />
      <EntityAuditTrail entityType="Employee" title="Employee Changes Log" />

      <ImportEmployeesModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onSuccess={handleImportSuccess}
      />
    </>
  );
};

export default EmployeesList;
