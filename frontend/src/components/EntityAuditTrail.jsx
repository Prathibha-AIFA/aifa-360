import React, { useState, useEffect, useCallback } from 'react';
import { History, ChevronDown, ChevronUp, RefreshCw, Eye } from 'lucide-react';
import { authFetch } from '@/utils/authFetch';
import AuditLogDetailsModal from '@/components/AuditLogDetailsModal';

const EntityAuditTrail = ({ entityType, entityId, title }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '20' });
      if (entityType) {
        params.append('entityTypes', entityType);
      }
      if (entityId) {
        params.append('search', String(entityId));
      }
      const response = await authFetch(`/api/audit?${params.toString()}`);
      if (response.ok) {
        const result = await response.json();
        setLogs(result.data || result);
      }
    } catch (err) {
      console.error('Failed to load audit trail:', err);
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId]);

  useEffect(() => {
    if (expanded) {
      loadLogs();
    }
  }, [expanded, loadLogs]);

  const getActionBadge = (action) => {
    const styles = {
      CREATE: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
      UPDATE: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
      DELETE: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
      LOGIN: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
      LOGOUT: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
    };
    return styles[action] || 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatChanges = (log) => {
    if (!log.changedFields) return null;
    try {
      const fields = JSON.parse(log.changedFields);
      return fields.join(', ');
    } catch {
      return null;
    }
  };

  return (
    <div className="mt-6 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
      {/* Header - always visible */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
      >
        <div className="flex items-center gap-2">
          <History size={16} className="text-gray-500 dark:text-gray-400" />
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {title || 'Activity Log'}
          </span>
          {logs.length > 0 && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              ({logs.length})
            </span>
          )}
        </div>
        {expanded ? (
          <ChevronUp size={16} className="text-gray-500" />
        ) : (
          <ChevronDown size={16} className="text-gray-500" />
        )}
      </button>

      {/* Expandable content */}
      {expanded && (
        <div className="border-t border-gray-200 dark:border-gray-700">
          {/* Refresh button */}
          <div className="flex justify-end px-4 py-2 border-b border-gray-100 dark:border-gray-700">
            <button
              onClick={loadLogs}
              disabled={loading}
              className="flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 disabled:opacity-50"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {loading && logs.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
              Loading audit trail...
            </div>
          ) : logs.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
              No audit logs found.
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-700 max-h-80 overflow-y-auto">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 flex items-start justify-between gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex px-1.5 py-0.5 text-xs font-medium rounded ${getActionBadge(log.action)}`}
                      >
                        {log.action}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {formatTime(log.timestamp)}
                      </span>
                    </div>
                    <div className="mt-1 text-sm text-gray-700 dark:text-gray-300 truncate">
                      {log.entityIdentifier || `ID: ${log.entityId}`}
                      {log.userName && (
                        <span className="text-gray-500 dark:text-gray-400"> by {log.userName}</span>
                      )}
                    </div>
                    {formatChanges(log) && (
                      <div className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 truncate">
                        Changed: {formatChanges(log)}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => setSelectedLog(log)}
                    className="flex-shrink-0 p-1 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded"
                    title="View details"
                  >
                    <Eye size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Detail Modal */}
      {selectedLog && (
        <AuditLogDetailsModal
          log={selectedLog}
          onClose={() => setSelectedLog(null)}
        />
      )}
    </div>
  );
};

export default EntityAuditTrail;
