import React, { useState } from 'react';
import AuditLogsGrid from '@/components/AuditLogsGrid';
import AuditLogDetailsModal from '@/components/AuditLogDetailsModal';
import { useAuditLogs } from '@/hooks/useAuditLogs';

const AuditLogs = () => {
  const [selectedAuditLog, setSelectedAuditLog] = useState(null);
  const auditLogState = useAuditLogs();

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Audit Logs
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Track system activities and changes
        </p>
      </div>
      <AuditLogsGrid
        {...auditLogState}
        onViewDetails={(log) => setSelectedAuditLog(log)}
      />
      {selectedAuditLog && (
        <AuditLogDetailsModal
          log={selectedAuditLog}
          onClose={() => setSelectedAuditLog(null)}
        />
      )}
    </div>
  );
};

export default AuditLogs;
