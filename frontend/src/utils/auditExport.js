function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

function dateStamp() {
  return new Date().toISOString().split('T')[0];
}

function formatChangedFields(changedFields) {
  if (!changedFields) return '';
  try {
    const parsed = JSON.parse(changedFields);
    return Array.isArray(parsed) ? parsed.join(', ') : String(parsed);
  } catch {
    return '';
  }
}

function formatTimestamp(timestamp) {
  return new Date(timestamp).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function exportToCSV(logs, filename = 'audit_logs') {
  if (!logs || logs.length === 0) return;

  const headers = [
    'Timestamp',
    'Action',
    'Entity Type',
    'Entity ID',
    'User',
    'IP Address',
    'Changed Fields',
  ];

  const rows = logs.map((log) => [
    formatTimestamp(log.timestamp),
    log.action,
    log.entityType,
    log.entityIdentifier || log.entityId || '',
    log.userName || 'System',
    log.ipAddress || '',
    formatChangedFields(log.changedFields),
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','),
    ),
  ].join('\n');

  downloadBlob(
    csvContent,
    `${filename}_${dateStamp()}.csv`,
    'text/csv;charset=utf-8;',
  );
}

export function exportToJSON(logs, filename = 'audit_logs') {
  if (!logs || logs.length === 0) return;

  const content = JSON.stringify(logs, null, 2);
  downloadBlob(
    content,
    `${filename}_${dateStamp()}.json`,
    'application/json;charset=utf-8;',
  );
}

export async function exportToPDF(logs, filename = 'audit_logs') {
  if (!logs || logs.length === 0) return;

  const { default: jsPDF } = await import('jspdf');
  await import('jspdf-autotable');

  const doc = new jsPDF('landscape');
  doc.setFontSize(16);
  doc.text('Audit Logs Report', 14, 20);
  doc.setFontSize(10);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);
  doc.text(`Total Records: ${logs.length}`, 14, 34);

  doc.autoTable({
    startY: 40,
    head: [
      [
        'Timestamp',
        'Action',
        'Entity Type',
        'Entity ID',
        'User',
        'IP Address',
        'Changed Fields',
      ],
    ],
    body: logs.map((log) => [
      formatTimestamp(log.timestamp),
      log.action,
      log.entityType,
      log.entityIdentifier || log.entityId || '',
      log.userName || 'System',
      log.ipAddress || '',
      formatChangedFields(log.changedFields),
    ]),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [79, 70, 229] },
    alternateRowStyles: { fillColor: [245, 247, 250] },
  });

  doc.save(`${filename}_${dateStamp()}.pdf`);
}

export async function exportToExcel(logs, filename = 'audit_logs') {
  if (!logs || logs.length === 0) return;

  const XLSX = await import('xlsx');

  const worksheetData = logs.map((log) => ({
    Timestamp: formatTimestamp(log.timestamp),
    Action: log.action,
    'Entity Type': log.entityType,
    'Entity ID': log.entityIdentifier || log.entityId || '',
    User: log.userName || 'System',
    Email: log.userEmail || '',
    'IP Address': log.ipAddress || '',
    'Changed Fields': formatChangedFields(log.changedFields),
    'Old Values': log.oldValues || '',
    'New Values': log.newValues || '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(worksheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Audit Logs');

  // Auto-width columns
  if (worksheetData.length > 0) {
    const colWidths = Object.keys(worksheetData[0]).map((key) => ({
      wch: Math.max(key.length + 2, 15),
    }));
    worksheet['!cols'] = colWidths;
  }

  XLSX.writeFile(workbook, `${filename}_${dateStamp()}.xlsx`);
}
