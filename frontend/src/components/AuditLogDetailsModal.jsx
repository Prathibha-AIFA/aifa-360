import { useEffect } from 'react';
import { X } from 'lucide-react';

const AuditLogDetailsModal = ({ log, onClose }) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);
  const parseJSON = (jsonString) => {
    try {
      return JSON.parse(jsonString);
    } catch {
      return null;
    }
  };

  const oldValues = parseJSON(log.oldValues);
  const newValues = parseJSON(log.newValues);

  const renderDiff = () => {
    if (!oldValues || !newValues) return null;

    const changedFields = parseJSON(log.changedFields) || [];

    return (
      <div className="space-y-2">
        {changedFields.map((field) => (
          <div key={field} className="border-b border-gray-200 dark:border-gray-700 pb-2">
            <div className="font-medium text-sm text-gray-700 dark:text-gray-300">{field}</div>
            <div className="grid grid-cols-2 gap-4 mt-1">
              <div className="bg-red-50 dark:bg-red-900/20 p-2 rounded">
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Old Value</div>
                <div className="text-sm text-red-700 dark:text-red-300 break-words">
                  {JSON.stringify(oldValues[field]) || 'null'}
                </div>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded">
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">New Value</div>
                <div className="text-sm text-green-700 dark:text-green-300 break-words">
                  {JSON.stringify(newValues[field]) || 'null'}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700 shrink-0">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            Audit Log Details
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 min-h-0 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Timestamp
              </div>
              <div className="text-sm text-gray-900 dark:text-gray-100">
                {new Date(log.timestamp).toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Action</div>
              <div className="text-sm text-gray-900 dark:text-gray-100">{log.action}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Entity Type
              </div>
              <div className="text-sm text-gray-900 dark:text-gray-100">{log.entityType}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">Entity ID</div>
              <div className="text-sm text-gray-900 dark:text-gray-100 font-mono">
                {log.entityIdentifier || log.entityId}
              </div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">User</div>
              <div className="text-sm text-gray-900 dark:text-gray-100">
                {log.userName || 'System'}
              </div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                IP Address
              </div>
              <div className="text-sm text-gray-900 dark:text-gray-100 font-mono">
                {log.ipAddress || 'N/A'}
              </div>
            </div>
          </div>

          {/* Changed Fields Diff */}
          {log.action === 'UPDATE' && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
                Changed Fields
              </h3>
              {renderDiff()}
            </div>
          )}

          {/* Full Data Views */}
          {log.action === 'CREATE' && newValues && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
                Created Data
              </h3>
              <pre className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg overflow-x-auto text-xs text-gray-800 dark:text-gray-200">
                {JSON.stringify(newValues, null, 2)}
              </pre>
            </div>
          )}

          {log.action === 'DELETE' && oldValues && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
                Deleted Data
              </h3>
              <pre className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg overflow-x-auto text-xs text-gray-800 dark:text-gray-200">
                {JSON.stringify(oldValues, null, 2)}
              </pre>
            </div>
          )}

          {/* User Agent */}
          {log.userAgent && (
            <div>
              <div className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                User Agent
              </div>
              <div className="text-xs text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-900 p-2 rounded font-mono break-words">
                {log.userAgent}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end p-6 border-t border-gray-200 dark:border-gray-700 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuditLogDetailsModal;
