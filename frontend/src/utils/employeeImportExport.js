/**
 * Employee Excel import/export utilities.
 * Template generation and Excel file parsing for bulk employee import.
 */

// Column configuration: maps Excel headers to DTO field names
export const EMPLOYEE_COLUMNS = [
  { header: 'Employee ID*', field: 'employeeId', required: true, hint: 'e.g. AL001 (must start with AL)' },
  { header: 'First Name*', field: 'firstName', required: true },
  { header: 'Last Name', field: 'lastName', required: false },
  { header: 'Date of Birth* (YYYY-MM-DD)', field: 'dateOfBirth', required: true, type: 'date', hint: '1990-01-15' },
  { header: 'Gender*', field: 'gender', required: true, masterData: 'GENDER' },
  { header: 'Contact Number*', field: 'contactNumber', required: true, hint: '+1 234 567 8900' },
  { header: 'Present Address*', field: 'presentAddress', required: true },
  { header: 'Permanent Address*', field: 'permanentAddress', required: true },
  { header: 'Personal Email*', field: 'personalEmail', required: true, hint: 'john@personal.com' },
  { header: 'Education*', field: 'education', required: true, masterData: 'EDUCATION_LEVEL' },
  { header: 'Blood Group*', field: 'bloodGroup', required: true, masterData: 'BLOOD_GROUP' },
  { header: 'Core Skills*', field: 'coreSkills', required: true, hint: 'JavaScript, React, Node.js' },
  { header: 'Primary Technology*', field: 'primaryTechnology', required: true, masterData: 'PRIMARY_TECHNOLOGY' },
  { header: 'Experience Years* (0-50)', field: 'experienceYears', required: true, type: 'number' },
  { header: 'Experience Months* (0-11)', field: 'experienceMonths', required: true, type: 'number' },
  { header: 'Date of Joining* (YYYY-MM-DD)', field: 'dateOfJoining', required: true, type: 'date', hint: '2024-01-01' },
  { header: 'Designation*', field: 'designation', required: true, masterData: 'DESIGNATION' },
  { header: 'Department*', field: 'department', required: true, masterData: 'DEPARTMENT' },
  { header: 'Company Email*', field: 'companyEmail', required: true, hint: 'john@company.com' },
  { header: 'Reporting To (ID)', field: 'reportingToId', required: false, type: 'number', hint: 'Database ID of manager' },
  { header: 'Through Other Partner', field: 'throughOtherPartner', required: false, masterData: 'PARTNER_COMPANY' },
  { header: 'Employee Location*', field: 'employeeLocation', required: true, masterData: 'EMPLOYEE_LOCATION' },
  { header: 'Is Offshore*', field: 'isOffshore', required: true, type: 'boolean', hint: 'Yes / No' },
  { header: 'Region*', field: 'region', required: true, masterData: 'REGION' },
  { header: 'Is Active', field: 'isActive', required: false, type: 'boolean', hint: 'Yes / No (default: Yes)' },
];

/**
 * Generate and download an Excel template with headers and a reference sheet.
 * @param {Object} masterData - Map of category code -> string[] from useMasterData hook
 */
export async function downloadImportTemplate(masterData = {}) {
  const XLSX = await import('xlsx');

  const wb = XLSX.utils.book_new();

  // Sheet 1: Employee Data (headers + one example row)
  const headers = EMPLOYEE_COLUMNS.map((c) => c.header);
  const wsData = [headers];

  // Example row for guidance
  wsData.push([
    'AL001',
    'John',
    'Doe',
    '1990-05-15',
    masterData.GENDER?.[0] || 'Male',
    '+1 234 567 8900',
    '123 Main St, City',
    '123 Main St, City',
    'john@personal.com',
    masterData.EDUCATION_LEVEL?.[0] || 'B.Tech',
    masterData.BLOOD_GROUP?.[0] || 'O+',
    'JavaScript, React, Node.js',
    masterData.PRIMARY_TECHNOLOGY?.[0] || 'Full Stack',
    5,
    6,
    '2024-01-15',
    masterData.DESIGNATION?.[0] || 'Software Engineer',
    masterData.DEPARTMENT?.[0] || 'Engineering',
    'john@company.com',
    '',
    '',
    masterData.EMPLOYEE_LOCATION?.[0] || 'Hyderabad',
    'No',
    masterData.REGION?.[0] || 'India',
    'Yes',
  ]);

  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Set column widths
  ws['!cols'] = EMPLOYEE_COLUMNS.map((c) => ({
    wch: Math.max(c.header.length + 2, 20),
  }));

  XLSX.utils.book_append_sheet(wb, ws, 'Employee Data');

  // Sheet 2: Valid Values reference
  const refData = [['Field', 'Valid Values']];
  const masterDataMapping = {
    Gender: masterData.GENDER || [],
    Education: masterData.EDUCATION_LEVEL || [],
    'Blood Group': masterData.BLOOD_GROUP || [],
    'Primary Technology': masterData.PRIMARY_TECHNOLOGY || [],
    Designation: masterData.DESIGNATION || [],
    Department: masterData.DEPARTMENT || [],
    'Employee Location': masterData.EMPLOYEE_LOCATION || [],
    Region: masterData.REGION || [],
    'Through Other Partner': masterData.PARTNER_COMPANY || [],
  };

  for (const [field, values] of Object.entries(masterDataMapping)) {
    if (values.length > 0) {
      refData.push([field, values.join(', ')]);
    } else {
      refData.push([field, '(no values configured)']);
    }
  }

  refData.push([]);
  refData.push(['Notes:']);
  refData.push(['- Fields marked with * in the header are required']);
  refData.push(['- Dates must be in YYYY-MM-DD format']);
  refData.push(['- Is Offshore and Is Active accept: Yes/No, TRUE/FALSE, 1/0']);
  refData.push(['- Reporting To (ID) is the numeric database ID of the manager']);
  refData.push(['- Employee IDs must start with AL (e.g., AL001). The prefix is auto-added if missing.']);
  refData.push(['- Delete the example row (row 2) before importing your data']);

  const wsRef = XLSX.utils.aoa_to_sheet(refData);
  wsRef['!cols'] = [{ wch: 25 }, { wch: 80 }];
  XLSX.utils.book_append_sheet(wb, wsRef, 'Valid Values');

  XLSX.writeFile(
    wb,
    `employee_import_template_${new Date().toISOString().split('T')[0]}.xlsx`,
  );
}

/**
 * Parse an uploaded Excel file into an array of employee objects.
 * @param {File} file - The uploaded .xlsx/.xls file
 * @returns {Promise<Array<Object>>} Parsed employee data with _rowNumber attached
 */
export async function parseEmployeeExcel(file) {
  const XLSX = await import('xlsx');

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });

        // Read the first sheet
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        // Convert to array of arrays
        const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        if (rawData.length < 2) {
          reject(
            new Error(
              'Excel file must have a header row and at least one data row',
            ),
          );
          return;
        }

        const headerRow = rawData[0].map((h) => String(h || '').trim());
        const dataRows = rawData
          .slice(1)
          .filter((row) =>
            row.some((cell) => cell !== undefined && cell !== null && cell !== ''),
          );

        if (dataRows.length === 0) {
          reject(new Error('No data rows found in the Excel file'));
          return;
        }

        if (dataRows.length > 500) {
          reject(
            new Error(
              `Too many rows (${dataRows.length}). Maximum allowed is 500 per import.`,
            ),
          );
          return;
        }

        // Map headers to column config
        const fieldMap = {};
        headerRow.forEach((header, index) => {
          const col = EMPLOYEE_COLUMNS.find((c) => c.header === header);
          if (col) {
            fieldMap[index] = col;
          }
        });

        // Check that we matched at least some required columns
        const matchedFields = Object.values(fieldMap).map((c) => c.field);
        const requiredFields = EMPLOYEE_COLUMNS.filter((c) => c.required).map(
          (c) => c.field,
        );
        const missingRequired = requiredFields.filter(
          (f) => !matchedFields.includes(f),
        );
        if (missingRequired.length > 0) {
          const missingHeaders = missingRequired.map((f) => {
            const col = EMPLOYEE_COLUMNS.find((c) => c.field === f);
            return col ? col.header : f;
          });
          reject(
            new Error(
              `Missing required columns: ${missingHeaders.join(', ')}. Please use the provided template.`,
            ),
          );
          return;
        }

        // Parse each data row
        const employees = dataRows.map((row, rowIndex) => {
          const employee = {};

          for (const [colIndex, col] of Object.entries(fieldMap)) {
            let value = row[parseInt(colIndex)];

            // Handle Excel date serial numbers for date fields
            if (
              col.type === 'date' &&
              typeof value === 'number'
            ) {
              const date = XLSX.SSF.parse_date_code(value);
              if (date) {
                value = `${date.y}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`;
              }
            }

            // Type conversions
            if (col.type === 'number') {
              if (value !== undefined && value !== null && value !== '') {
                value = parseInt(value, 10);
                if (isNaN(value)) value = 0;
              } else {
                value = 0;
              }
            } else if (col.type === 'boolean') {
              if (typeof value === 'string') {
                value = ['yes', 'true', '1'].includes(
                  value.toLowerCase().trim(),
                );
              } else if (typeof value === 'number') {
                value = value === 1;
              } else {
                value = Boolean(value);
              }
            } else {
              // String fields
              if (value !== undefined && value !== null) {
                value = String(value).trim();
              } else {
                value = '';
              }
            }

            employee[col.field] = value;
          }

          // Auto-prepend AL prefix to employee ID if missing
          if (employee.employeeId && !employee.employeeId.startsWith('AL')) {
            employee.employeeId = 'AL' + employee.employeeId;
          }

          // Defaults
          if (employee.isActive === undefined || employee.isActive === '') {
            employee.isActive = true;
          }
          if (
            employee.reportingToId === '' ||
            employee.reportingToId === 0 ||
            employee.reportingToId === undefined
          ) {
            employee.reportingToId = null;
          }
          if (!employee.throughOtherPartner) {
            employee.throughOtherPartner = null;
          }
          if (!employee.lastName) {
            employee.lastName = '';
          }

          // Track original Excel row for error cross-referencing
          employee._rowNumber = rowIndex + 2;

          return employee;
        });

        resolve(employees);
      } catch (err) {
        reject(new Error(`Failed to parse Excel file: ${err.message}`));
      }
    };

    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
}
