import React, { useState, useRef } from 'react';
import {
  Upload,
  Download,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import ModalHeader from '@/components/common/Modal/ModalHeader';
import { useMasterData } from '@/hooks/useMasterData';
import { authFetch } from '@/utils/authFetch';
import {
  downloadImportTemplate,
  parseEmployeeExcel,
  EMPLOYEE_COLUMNS,
} from '@/utils/employeeImportExport';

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

const STEPS = {
  UPLOAD: 'upload',
  PREVIEW: 'preview',
  VALIDATION: 'validation',
  SUCCESS: 'success',
};

const ImportEmployeesModal = ({ isOpen, onClose, onSuccess }) => {
  const [step, setStep] = useState(STEPS.UPLOAD);
  const [file, setFile] = useState(null);
  const [parsedData, setParsedData] = useState([]);
  const [validationErrors, setValidationErrors] = useState([]);
  const [validationSummary, setValidationSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [parseError, setParseError] = useState('');
  const [importResult, setImportResult] = useState(null);
  const fileInputRef = useRef(null);

  const { data: masterData, loading: masterDataLoading } =
    useMasterData(MASTER_DATA_CATEGORIES);

  const handleClose = () => {
    if (step === STEPS.SUCCESS) {
      onSuccess?.();
    }
    // Reset state
    setStep(STEPS.UPLOAD);
    setFile(null);
    setParsedData([]);
    setValidationErrors([]);
    setValidationSummary(null);
    setParseError('');
    setImportResult(null);
    onClose();
  };

  const handleDownloadTemplate = async () => {
    try {
      await downloadImportTemplate(masterData);
    } catch (err) {
      setParseError('Failed to generate template. Please try again.');
    }
  };

  const handleFileSelect = async (selectedFile) => {
    if (!selectedFile) return;

    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
    ];
    const validExtensions = ['.xlsx', '.xls'];
    const ext = selectedFile.name
      .substring(selectedFile.name.lastIndexOf('.'))
      .toLowerCase();

    if (!validTypes.includes(selectedFile.type) && !validExtensions.includes(ext)) {
      setParseError('Please upload an Excel file (.xlsx or .xls)');
      return;
    }

    setFile(selectedFile);
    setParseError('');
    setLoading(true);

    try {
      const data = await parseEmployeeExcel(selectedFile);
      setParsedData(data);
      setStep(STEPS.PREVIEW);
    } catch (err) {
      setParseError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) handleFileSelect(droppedFile);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleValidateAndImport = async () => {
    setLoading(true);
    setParseError('');

    try {
      // Strip _rowNumber before sending to backend
      const payload = parsedData.map(({ _rowNumber, ...rest }) => rest);

      const response = await authFetch('/api/employees/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employees: payload }),
      });

      const result = await response.json();

      if (result.success) {
        setImportResult(result);
        setStep(STEPS.SUCCESS);
      } else {
        setValidationErrors(result.errors || []);
        setValidationSummary(result.summary);
        setStep(STEPS.VALIDATION);
      }
    } catch (err) {
      setParseError('Failed to communicate with server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBackToUpload = () => {
    setStep(STEPS.UPLOAD);
    setFile(null);
    setParsedData([]);
    setValidationErrors([]);
    setValidationSummary(null);
    setParseError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Preview columns to show (subset for readability)
  const previewColumns = [
    'employeeId',
    'firstName',
    'lastName',
    'gender',
    'companyEmail',
    'department',
    'designation',
    'dateOfJoining',
    'region',
  ];

  const getColumnLabel = (field) => {
    const col = EMPLOYEE_COLUMNS.find((c) => c.field === field);
    return col ? col.header.replace('*', '').replace(/\(.*\)/, '').trim() : field;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col mx-4">
        <ModalHeader
          title="Import Employees from Excel"
          icon={FileSpreadsheet}
          onClose={handleClose}
        />

        <div className="flex-1 overflow-y-auto p-6">
          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-6">
            {[
              { key: STEPS.UPLOAD, label: 'Upload' },
              { key: STEPS.PREVIEW, label: 'Preview' },
              { key: STEPS.VALIDATION, label: 'Validate' },
              { key: STEPS.SUCCESS, label: 'Done' },
            ].map((s, idx) => (
              <React.Fragment key={s.key}>
                {idx > 0 && (
                  <div className="flex-1 h-px bg-gray-300 dark:bg-gray-600" />
                )}
                <div
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
                    step === s.key
                      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300'
                      : Object.values(STEPS).indexOf(s.key) <
                          Object.values(STEPS).indexOf(step)
                        ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                        : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                  }`}
                >
                  {s.label}
                </div>
              </React.Fragment>
            ))}
          </div>

          {/* UPLOAD STEP */}
          {step === STEPS.UPLOAD && (
            <div className="space-y-6">
              {/* Download template */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <Download className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <h4 className="text-sm font-semibold text-blue-800 dark:text-blue-300">
                      Step 1: Download the template
                    </h4>
                    <p className="text-sm text-blue-700 dark:text-blue-400 mt-1">
                      Download the Excel template, fill it with employee data,
                      then upload below. The template includes a &quot;Valid
                      Values&quot; reference sheet with all allowed dropdown
                      values.
                    </p>
                    <button
                      onClick={handleDownloadTemplate}
                      disabled={masterDataLoading}
                      className="mt-3 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm disabled:opacity-50"
                    >
                      <Download size={16} />
                      {masterDataLoading
                        ? 'Loading master data...'
                        : 'Download Template'}
                    </button>
                  </div>
                </div>
              </div>

              {/* File upload area */}
              <div>
                <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
                  Step 2: Upload filled Excel file
                </h4>
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center cursor-pointer hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={(e) => handleFileSelect(e.target.files[0])}
                    className="hidden"
                  />
                  {loading ? (
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Parsing Excel file...
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="w-10 h-10 text-gray-400" />
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Drop your Excel file here or{' '}
                        <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                          click to browse
                        </span>
                      </p>
                      <p className="text-xs text-gray-400 dark:text-gray-500">
                        Accepted formats: .xlsx, .xls (max 500 rows)
                      </p>
                    </div>
                  )}
                </div>
                {file && !loading && (
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    Selected: <span className="font-medium">{file.name}</span>
                  </p>
                )}
              </div>

              {/* Parse error */}
              {parseError && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700 dark:text-red-400">
                    {parseError}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* PREVIEW STEP */}
          {step === STEPS.PREVIEW && (
            <div className="space-y-4">
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-green-800 dark:text-green-300">
                    <span className="font-semibold">{parsedData.length}</span>{' '}
                    employee(s) parsed from &quot;{file?.name}&quot;. Review the
                    data below and click &quot;Validate & Import&quot;.
                  </p>
                </div>
              </div>

              {/* Data preview table */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                          Row
                        </th>
                        {previewColumns.map((field) => (
                          <th
                            key={field}
                            className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase whitespace-nowrap"
                          >
                            {getColumnLabel(field)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {parsedData.map((emp, idx) => (
                        <tr
                          key={idx}
                          className="hover:bg-gray-50 dark:hover:bg-gray-700/50"
                        >
                          <td className="px-3 py-2 text-gray-500 dark:text-gray-400">
                            {emp._rowNumber}
                          </td>
                          {previewColumns.map((field) => (
                            <td
                              key={field}
                              className={`px-3 py-2 whitespace-nowrap max-w-48 truncate ${
                                EMPLOYEE_COLUMNS.find((c) => c.field === field)
                                  ?.required &&
                                (emp[field] === '' ||
                                  emp[field] === undefined ||
                                  emp[field] === null)
                                  ? 'text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/20'
                                  : 'text-gray-900 dark:text-gray-200'
                              }`}
                              title={String(emp[field] ?? '')}
                            >
                              {emp[field] !== null && emp[field] !== undefined
                                ? String(emp[field])
                                : ''}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {parseError && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700 dark:text-red-400">
                    {parseError}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* VALIDATION ERRORS STEP */}
          {step === STEPS.VALIDATION && (
            <div className="space-y-4">
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-red-800 dark:text-red-300">
                    {validationSummary?.invalid} of {validationSummary?.total}{' '}
                    row(s) have validation errors
                  </p>
                  <p className="text-sm text-red-700 dark:text-red-400 mt-1">
                    No data was saved. Fix the issues in your Excel file and
                    re-upload.
                  </p>
                </div>
              </div>

              {/* Errors table */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                          Row
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                          Field
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">
                          Error
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {validationErrors.map((err, idx) => (
                        <tr
                          key={idx}
                          className="hover:bg-gray-50 dark:hover:bg-gray-700/50"
                        >
                          <td className="px-4 py-2 text-gray-900 dark:text-gray-200 font-medium">
                            {err.row}
                          </td>
                          <td className="px-4 py-2 text-gray-600 dark:text-gray-400">
                            <code className="text-xs bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded">
                              {getColumnLabel(err.field)}
                            </code>
                          </td>
                          <td className="px-4 py-2 text-red-600 dark:text-red-400">
                            {err.message}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUCCESS STEP */}
          {step === STEPS.SUCCESS && (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Import Successful
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
                Successfully imported{' '}
                <span className="font-semibold">
                  {importResult?.summary?.total || parsedData.length}
                </span>{' '}
                employee(s). The employee list will be refreshed automatically.
              </p>
            </div>
          )}
        </div>

        {/* Footer with actions */}
        <div className="px-6 py-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex justify-between">
          <div>
            {(step === STEPS.PREVIEW || step === STEPS.VALIDATION) && (
              <button
                onClick={handleBackToUpload}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <ArrowLeft size={16} />
                {step === STEPS.VALIDATION ? 'Fix & Re-upload' : 'Back'}
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              {step === STEPS.SUCCESS ? 'Close' : 'Cancel'}
            </button>
            {step === STEPS.PREVIEW && (
              <button
                onClick={handleValidateAndImport}
                disabled={loading || parsedData.length === 0}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Validating...
                  </>
                ) : (
                  <>
                    <Upload size={16} />
                    Validate & Import
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImportEmployeesModal;
