import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useMasterData } from '../hooks/useMasterData';
import { authFetch } from '@/utils/authFetch';
import EntityAuditTrail from '@/components/EntityAuditTrail';

// Master data category codes - values are fetched from the backend
const MASTER_DATA_CATEGORIES = [
  'DEPARTMENT',
  'DESIGNATION',
  'EMPLOYEE_LOCATION',
  'REGION',
  'PRIMARY_TECHNOLOGY',
  'EDUCATION_LEVEL',
  'PARTNER_COMPANY',
  'BLOOD_GROUP',
  'GENDER',
];

const EmployeeForm = () => {
  const navigate = useNavigate();
  const { id, mode } = useParams(); // mode: 'edit', 'view' (undefined for add)
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState([]);

  // Fetch all dropdown data from master data API
  const { data: masterData, loading: masterDataLoading } = useMasterData(MASTER_DATA_CATEGORIES);
  const DEPARTMENTS = masterData.DEPARTMENT || [];
  const DESIGNATIONS = masterData.DESIGNATION || [];
  const EMPLOYEE_LOCATIONS = masterData.EMPLOYEE_LOCATION || [];
  const REGIONS = masterData.REGION || [];
  const PRIMARY_TECHNOLOGIES = masterData.PRIMARY_TECHNOLOGY || [];
  const EDUCATION_LEVELS = masterData.EDUCATION_LEVEL || [];
  const PARTNER_COMPANIES = masterData.PARTNER_COMPANY || [];
  const BLOOD_GROUPS = masterData.BLOOD_GROUP || [];
  const GENDERS = masterData.GENDER || [];

  // Determine the form mode
  const isAddMode = !id; // If no id, it's add mode
  const isEditMode = id && mode === 'edit';
  const isReadOnly = id && mode === 'view';

  const EMPLOYEE_ID_PREFIX = 'AL';

  const [employeeForm, setEmployeeForm] = useState({
    employeeId: EMPLOYEE_ID_PREFIX,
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
    dateOfJoining: '',
    designation: '',
    department: '',
    companyEmail: '',
    reportingToId: null,
    throughOtherPartner: 'None',
    employeeLocation: '',
    resumePath: '',
    isOffshore: false,
    region: '',
    isActive: true,
  });

  const [sameAsPresent, setSameAsPresent] = useState(false);
  const [errors, setErrors] = useState({});
  const [backendError, setBackendError] = useState('');

  // Load employee data if editing or viewing
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // Load employees for reporting dropdown
        const employeesData = await authFetch('/api/employees').then(r => r.json());
        setEmployees(employeesData);

        // If editing or viewing, load the specific employee
        if (id && (isEditMode || isReadOnly)) {
          const response = await authFetch(`/api/employees/${id}`);
          const employee = await response.json();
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
            dateOfJoining: employee.dateOfJoining.split('T')[0],
            designation: employee.designation,
            department: employee.department,
            companyEmail: employee.companyEmail,
            reportingToId: employee.reportingToId,
            throughOtherPartner: employee.throughOtherPartner || 'None',
            employeeLocation: employee.employeeLocation,
            resumePath: employee.resumePath || '',
            isOffshore: employee.isOffshore,
            region: employee.region,
            isActive: employee.isActive,
          });
          setSameAsPresent(employee.presentAddress === employee.permanentAddress);
        }
      } catch (err) {
        console.error('Error loading data:', err);
        alert('Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id, mode]);

  // Validation functions
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePhone = (phone) => {
    // Accepts formats: 10 digits, with optional +, -, (), spaces
    const phoneRegex = /^[\+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,4}[-\s\.]?[0-9]{1,9}$/;
    return phoneRegex.test(phone) && phone.replace(/\D/g, '').length >= 10;
  };

  const validateAge = (dateOfBirth) => {
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    const age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      return age - 1;
    }
    return age;
  };

  const validateField = (field, value) => {
    let error = '';

    switch (field) {
      case 'employeeId':
        if (!value || !value.trim() || value.trim() === EMPLOYEE_ID_PREFIX) {
          error = 'Employee ID is required';
        }
        break;
      case 'firstName':
        if (!value || !value.trim()) {
          error = 'First name is required';
        }
        break;
      case 'dateOfBirth':
        if (!value) {
          error = 'Date of birth is required';
        } else {
          const age = validateAge(value);
          if (age < 18) {
            error = 'Employee must be at least 18 years old';
          } else if (age > 100) {
            error = 'Please enter a valid date of birth';
          }
        }
        break;
      case 'contactNumber':
        if (!value || !value.trim()) {
          error = 'Contact number is required';
        } else if (!validatePhone(value)) {
          error = 'Please enter a valid phone number (at least 10 digits)';
        }
        break;
      case 'presentAddress':
        if (!value || !value.trim()) {
          error = 'Present address is required';
        }
        break;
      case 'permanentAddress':
        if (!value || !value.trim()) {
          error = 'Permanent address is required';
        }
        break;
      case 'personalEmail':
        if (!value || !value.trim()) {
          error = 'Personal email is required';
        } else if (!validateEmail(value)) {
          error = 'Please enter a valid email address';
        }
        break;
      case 'companyEmail':
        if (!value || !value.trim()) {
          error = 'Company email is required';
        } else if (!validateEmail(value)) {
          error = 'Please enter a valid email address';
        }
        break;
      case 'education':
        if (!value || !value.trim()) {
          error = 'Education is required';
        }
        break;
      case 'coreSkills':
        if (!value || !value.trim()) {
          error = 'Core skills are required';
        }
        break;
      case 'primaryTechnology':
        if (!value || !value.trim()) {
          error = 'Primary technology is required';
        }
        break;
      case 'experienceYears':
        if (value < 0) {
          error = 'Experience years cannot be negative';
        } else if (value > 50) {
          error = 'Experience years cannot exceed 50';
        }
        break;
      case 'experienceMonths':
        if (value < 0) {
          error = 'Experience months cannot be negative';
        } else if (value > 11) {
          error = 'Experience months cannot exceed 11';
        }
        break;
      case 'dateOfJoining':
        if (!value) {
          error = 'Date of joining is required';
        }
        break;
      case 'designation':
        if (!value || !value.trim()) {
          error = 'Designation is required';
        }
        break;
      case 'department':
        if (!value || !value.trim()) {
          error = 'Department is required';
        }
        break;
      case 'employeeLocation':
        if (!value || !value.trim()) {
          error = 'Employee location is required';
        }
        break;
      case 'region':
        if (!value || !value.trim()) {
          error = 'Region is required';
        }
        break;
    }

    return error;
  };

  const validateAllFields = () => {
    const newErrors = {};

    const fieldsToValidate = [
      'employeeId', 'firstName', 'dateOfBirth', 'contactNumber',
      'presentAddress', 'permanentAddress', 'personalEmail', 'education',
      'coreSkills', 'primaryTechnology', 'experienceYears', 'experienceMonths',
      'dateOfJoining', 'designation', 'department', 'companyEmail',
      'employeeLocation', 'region'
    ];

    fieldsToValidate.forEach(field => {
      const error = validateField(field, employeeForm[field]);
      if (error) {
        newErrors[field] = error;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleEmployeeFormChange = (field, value) => {
    setEmployeeForm(prev => ({ ...prev, [field]: value }));

    // Clear backend error when user starts typing
    if (backendError) {
      setBackendError('');
    }

    // Validate field on change
    const error = validateField(field, value);
    setErrors(prev => ({
      ...prev,
      [field]: error
    }));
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

  const getInputClasses = (fieldName, isDisabled = false) => {
    const hasError = errors[fieldName];
    const baseClasses = 'w-full px-3 py-2 border rounded-lg';
    const normalClasses = 'dark:border-gray-600 dark:bg-gray-700 dark:text-white';
    const errorClasses = 'border-red-500 dark:border-red-500 bg-red-50 dark:bg-red-900/20';
    const disabledClasses = 'bg-gray-50 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed';

    if (isDisabled) {
      return `${baseClasses} ${normalClasses} ${disabledClasses}`;
    }

    return `${baseClasses} ${hasError ? errorClasses : normalClasses} focus:ring-2 ${hasError ? 'focus:ring-red-500' : 'focus:ring-indigo-500'} outline-none transition-colors`;
  };

  const ErrorMessage = ({ fieldName }) => {
    if (!errors[fieldName]) return null;
    return (
      <p className="mt-1 text-sm text-red-600 dark:text-red-400 flex items-start gap-1">
        <span className="font-medium">⚠</span>
        <span>{errors[fieldName]}</span>
      </p>
    );
  };

  const handleSave = async () => {
    // Clear previous backend errors
    setBackendError('');

    // Validate all fields
    const isValid = validateAllFields();
    if (!isValid) {
      setBackendError('Please fix the validation errors above before submitting.');
      // Scroll to top to show errors
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    try {
      let response;
      if (isEditMode) {
        response = await authFetch(`/api/employees/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(employeeForm),
        });
      } else {
        response = await authFetch('/api/employees', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(employeeForm),
        });
      }

      // Handle backend validation errors
      if (!response.ok) {
        const errorData = await response.json();
        const errorMessage = errorData.message || 'Failed to save employee';

        // Check for specific backend validation errors
        if (errorMessage.includes('Employee ID') && errorMessage.includes('already exists')) {
          setErrors(prev => ({
            ...prev,
            employeeId: errorMessage
          }));
          setBackendError(errorMessage);
        } else if (errorMessage.includes('Company email') && errorMessage.includes('already exists')) {
          setErrors(prev => ({
            ...prev,
            companyEmail: errorMessage
          }));
          setBackendError(errorMessage);
        } else if (errorMessage.includes('cannot report to themselves')) {
          setErrors(prev => ({
            ...prev,
            reportingToId: errorMessage
          }));
          setBackendError(errorMessage);
        } else {
          setBackendError(errorMessage);
        }

        // Scroll to top to show error
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Success - navigate back to employees list
      navigate('/employees');
    } catch (err) {
      setBackendError('Failed to save employee. Please check your connection and try again.');
      console.error('Error saving employee:', err);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCancel = () => {
    navigate('/employees');
  };

  if (loading || masterDataLoading) {
    return (
      <div className="w-full h-full">
        <div className="mb-6">
          <button
            onClick={handleCancel}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Employees
          </button>
          <div className="h-7 w-48 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700">
          <div className="p-6 space-y-6">
            {/* Section skeletons */}
            {[...Array(3)].map((_, sectionIdx) => (
              <div key={sectionIdx} className="animate-pulse">
                <div className="h-5 w-36 bg-gray-200 dark:bg-gray-700 rounded mb-4 border-b dark:border-gray-700 pb-2" />
                <div className="grid grid-cols-2 gap-4">
                  {[...Array(sectionIdx === 0 ? 8 : sectionIdx === 1 ? 4 : 10)].map((_, i) => (
                    <div key={i}>
                      <div className="h-3 w-28 bg-gray-200 dark:bg-gray-700 rounded mb-1" />
                      <div className="h-9 w-full bg-gray-200 dark:bg-gray-700 rounded-lg" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="px-6 py-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 flex justify-end gap-3 animate-pulse">
            <div className="h-9 w-20 bg-gray-200 dark:bg-gray-700 rounded-lg" />
            <div className="h-9 w-32 bg-gray-200 dark:bg-gray-700 rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full">
          {/* Header */}
          <div className="mb-6">
            <button
              onClick={handleCancel}
              className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white mb-4"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Employees
            </button>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              {isReadOnly ? 'View' : isEditMode ? 'Edit' : 'Add'} Employee
            </h2>
          </div>

          {/* Backend Error Display */}
          {backendError && (
            <div className="bg-red-50 dark:bg-red-900/30 border-2 border-red-500 dark:border-red-600 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-3">
                <span className="text-2xl">🚫</span>
                <div>
                  <h3 className="text-red-800 dark:text-red-300 font-semibold mb-1">Validation Error</h3>
                  <p className="text-red-700 dark:text-red-400">{backendError}</p>
                </div>
              </div>
            </div>
          )}

          {/* Form */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700">
            <div className="p-6 space-y-6">
              {/* Personal Details Section */}
              <div>
                <h4 className="text-md font-semibold text-gray-700 dark:text-gray-200 mb-4 border-b dark:border-gray-700 pb-2">
                  Personal Details
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Employee ID <span className="text-red-500">*</span>
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 border border-r-0 rounded-l-lg bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-200 font-semibold text-sm select-none">
                        {EMPLOYEE_ID_PREFIX}
                      </span>
                      <input
                        type="text"
                        value={employeeForm.employeeId.startsWith(EMPLOYEE_ID_PREFIX) ? employeeForm.employeeId.slice(EMPLOYEE_ID_PREFIX.length) : employeeForm.employeeId}
                        onChange={(e) => handleEmployeeFormChange('employeeId', EMPLOYEE_ID_PREFIX + e.target.value)}
                        disabled={isReadOnly}
                        className={`${getInputClasses('employeeId', isReadOnly)} rounded-l-none`}
                        placeholder="001"
                      />
                    </div>
                    <ErrorMessage fieldName="employeeId" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      First Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={employeeForm.firstName}
                      onChange={(e) => handleEmployeeFormChange('firstName', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('firstName', isReadOnly)}
                    />
                    <ErrorMessage fieldName="firstName" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={employeeForm.lastName}
                      onChange={(e) => handleEmployeeFormChange('lastName', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('lastName', isReadOnly)}
                    />
                    <ErrorMessage fieldName="lastName" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Date of Birth <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={employeeForm.dateOfBirth}
                      onChange={(e) => handleEmployeeFormChange('dateOfBirth', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('dateOfBirth', isReadOnly)}
                    />
                    <ErrorMessage fieldName="dateOfBirth" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Gender <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={employeeForm.gender}
                      onChange={(e) => handleEmployeeFormChange('gender', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('gender', isReadOnly)}
                    >
                      {GENDERS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                    <ErrorMessage fieldName="gender" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Contact Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={employeeForm.contactNumber}
                      onChange={(e) => handleEmployeeFormChange('contactNumber', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('contactNumber', isReadOnly)}
                      placeholder="e.g., +1 234 567 8900"
                    />
                    <ErrorMessage fieldName="contactNumber" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Present Address <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={employeeForm.presentAddress}
                      onChange={(e) => handleEmployeeFormChange('presentAddress', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('presentAddress', isReadOnly)}
                      rows="2"
                    />
                    <ErrorMessage fieldName="presentAddress" />
                  </div>
                  <div className="col-span-2">
                    <div className="flex items-center gap-2 mb-1">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Permanent Address <span className="text-red-500">*</span>
                      </label>
                      <label className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-300">
                        <input
                          type="checkbox"
                          checked={sameAsPresent}
                          onChange={(e) => handleSameAsPresentChange(e.target.checked)}
                          className="rounded"
                          disabled={isReadOnly}
                        />
                        Same as present address
                      </label>
                    </div>
                    <textarea
                      value={employeeForm.permanentAddress}
                      onChange={(e) => handleEmployeeFormChange('permanentAddress', e.target.value)}
                      className={getInputClasses('permanentAddress', isReadOnly || sameAsPresent)}
                      rows="2"
                      disabled={isReadOnly || sameAsPresent}
                    />
                    <ErrorMessage fieldName="permanentAddress" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Personal Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={employeeForm.personalEmail}
                      onChange={(e) => handleEmployeeFormChange('personalEmail', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('personalEmail', isReadOnly)}
                      placeholder="john@example.com"
                    />
                    <ErrorMessage fieldName="personalEmail" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Education <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={employeeForm.education}
                      onChange={(e) => handleEmployeeFormChange('education', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('education', isReadOnly)}
                    >
                      <option value="">Select Education</option>
                      {EDUCATION_LEVELS.map((edu) => (
                        <option key={edu} value={edu}>
                          {edu}
                        </option>
                      ))}
                    </select>
                    <ErrorMessage fieldName="education" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Blood Group <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={employeeForm.bloodGroup}
                      onChange={(e) => handleEmployeeFormChange('bloodGroup', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('bloodGroup', isReadOnly)}
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                    <ErrorMessage fieldName="bloodGroup" />
                  </div>
                </div>
              </div>

              {/* Professional Details Section */}
              <div>
                <h4 className="text-md font-semibold text-gray-700 dark:text-gray-200 mb-4 border-b dark:border-gray-700 pb-2">
                  Professional Details
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Core Skills <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={employeeForm.coreSkills}
                      onChange={(e) => handleEmployeeFormChange('coreSkills', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('coreSkills', isReadOnly)}
                      rows="2"
                      placeholder="e.g., JavaScript, React, Node.js"
                    />
                    <ErrorMessage fieldName="coreSkills" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Primary Technology/Area <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={employeeForm.primaryTechnology}
                      onChange={(e) => handleEmployeeFormChange('primaryTechnology', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('primaryTechnology', isReadOnly)}
                    >
                      <option value="">Select Technology</option>
                      {PRIMARY_TECHNOLOGIES.map((tech) => (
                        <option key={tech} value={tech}>
                          {tech}
                        </option>
                      ))}
                    </select>
                    <ErrorMessage fieldName="primaryTechnology" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Experience (Years) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="50"
                        value={employeeForm.experienceYears}
                        onChange={(e) => handleEmployeeFormChange('experienceYears', parseInt(e.target.value) || 0)}
                        disabled={isReadOnly}
                        className={getInputClasses('experienceYears', isReadOnly)}
                      />
                      <ErrorMessage fieldName="experienceYears" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Experience (Months) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="11"
                        value={employeeForm.experienceMonths}
                        onChange={(e) => handleEmployeeFormChange('experienceMonths', parseInt(e.target.value) || 0)}
                        disabled={isReadOnly}
                        className={getInputClasses('experienceMonths', isReadOnly)}
                      />
                      <ErrorMessage fieldName="experienceMonths" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Employment Details Section */}
              <div>
                <h4 className="text-md font-semibold text-gray-700 dark:text-gray-200 mb-4 border-b dark:border-gray-700 pb-2">
                  Employment Details
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Date of Joining <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={employeeForm.dateOfJoining}
                      onChange={(e) => handleEmployeeFormChange('dateOfJoining', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('dateOfJoining', isReadOnly)}
                    />
                    <ErrorMessage fieldName="dateOfJoining" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Designation <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={employeeForm.designation}
                      onChange={(e) => handleEmployeeFormChange('designation', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('designation', isReadOnly)}
                    >
                      <option value="">Select Designation</option>
                      {DESIGNATIONS.map((des) => (
                        <option key={des} value={des}>
                          {des}
                        </option>
                      ))}
                    </select>
                    <ErrorMessage fieldName="designation" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Department <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={employeeForm.department}
                      onChange={(e) => handleEmployeeFormChange('department', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('department', isReadOnly)}
                    >
                      <option value="">Select Department</option>
                      {DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                    <ErrorMessage fieldName="department" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Company Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={employeeForm.companyEmail}
                      onChange={(e) => handleEmployeeFormChange('companyEmail', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('companyEmail', isReadOnly)}
                      placeholder="john@company.com"
                    />
                    <ErrorMessage fieldName="companyEmail" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Reporting To
                    </label>
                    <select
                      value={employeeForm.reportingToId || ''}
                      onChange={(e) => handleEmployeeFormChange('reportingToId', e.target.value ? parseInt(e.target.value) : null)}
                      disabled={isReadOnly}
                      className={getInputClasses('reportingToId', isReadOnly)}
                    >
                      <option value="">None</option>
                      {employees
                        .filter(emp => !id || emp.id !== parseInt(id))
                        .map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.firstName} {emp.lastName} ({emp.employeeId})
                          </option>
                        ))}
                    </select>
                    <ErrorMessage fieldName="reportingToId" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Through Other Partner
                    </label>
                    <select
                      value={employeeForm.throughOtherPartner}
                      onChange={(e) => handleEmployeeFormChange('throughOtherPartner', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('throughOtherPartner', isReadOnly)}
                    >
                      {PARTNER_COMPANIES.map((partner) => (
                        <option key={partner} value={partner}>
                          {partner}
                        </option>
                      ))}
                    </select>
                    <ErrorMessage fieldName="throughOtherPartner" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Employee Location <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={employeeForm.employeeLocation}
                      onChange={(e) => handleEmployeeFormChange('employeeLocation', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('employeeLocation', isReadOnly)}
                    >
                      <option value="">Select Location</option>
                      {EMPLOYEE_LOCATIONS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                    <ErrorMessage fieldName="employeeLocation" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Region <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={employeeForm.region}
                      onChange={(e) => handleEmployeeFormChange('region', e.target.value)}
                      disabled={isReadOnly}
                      className={getInputClasses('region', isReadOnly)}
                    >
                      <option value="">Select Region</option>
                      {REGIONS.map((reg) => (
                        <option key={reg} value={reg}>
                          {reg}
                        </option>
                      ))}
                    </select>
                    <ErrorMessage fieldName="region" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Offshore <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={employeeForm.isOffshore.toString()}
                      onChange={(e) => handleEmployeeFormChange('isOffshore', e.target.value === 'true')}
                      disabled={isReadOnly}
                      className={getInputClasses('isOffshore', isReadOnly)}
                    >
                      <option value="false">No</option>
                      <option value="true">Yes</option>
                    </select>
                    <ErrorMessage fieldName="isOffshore" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Employment Status <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={employeeForm.isActive.toString()}
                      onChange={(e) => handleEmployeeFormChange('isActive', e.target.value === 'true')}
                      disabled={isReadOnly}
                      className={getInputClasses('isActive', isReadOnly)}
                    >
                      <option value="true">Active</option>
                      <option value="false">Inactive</option>
                    </select>
                    <ErrorMessage fieldName="isActive" />
                  </div>
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="px-6 py-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 flex justify-end gap-3">
              <button
                onClick={handleCancel}
                className="px-6 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg"
              >
                {isReadOnly ? 'Close' : 'Cancel'}
              </button>
              {!isReadOnly && (
                <button
                  onClick={handleSave}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                  {isEditMode ? 'Save Changes' : 'Create Employee'}
                </button>
              )}
            </div>
          </div>

          {/* Audit Trail - only for existing employees */}
          {!isAddMode && (
            <EntityAuditTrail entityType="Employee" entityId={employeeForm.employeeId} title="Employee Activity Log" />
          )}
    </div>
  );
};

export default EmployeeForm;
