import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { PageHeader, EmptyState } from '@/components/common/UiPrimitives';
import { History, Loader2 } from 'lucide-react';

export const AdminAuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await api.getAdminAuditLogs(0, 50);
        const list = res.content || res || [];
        setLogs(Array.isArray(list) ? list : []);
      } catch (err) {
        console.error('Failed to load audit logs:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administrative Audit Trail & Security Ledger"
        subtitle="Traceable log of administrative actions, company verification decisions, and status overrides"
        icon={History}
        badge={`${logs.length} Entries`}
      />

      <div className="portal-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Log ID</th>
                <th>Timestamp</th>
                <th>Administrator</th>
                <th>Action Code</th>
                <th>Target Entity</th>
                <th>Description & Remarks</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      <span>Retrieving institutional audit logs...</span>
                    </div>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={History}
                      title="No audit records yet"
                      description="Administrative verification and moderation actions will be recorded here."
                    />
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="font-mono text-xs text-slate-500">LOG-{String(log.id).padStart(4, '0')}</td>
                    <td className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="font-semibold text-navy-900">
                      {log.adminName || 'System Administrator'}
                    </td>
                    <td>
                      <span className="font-mono text-xs px-2.5 py-0.5 bg-blue-50 text-blue-700 rounded-full border border-blue-200 font-semibold">
                        {log.actionType}
                      </span>
                    </td>
                    <td className="text-xs text-slate-600">{log.entityType || '—'}</td>
                    <td className="text-xs text-slate-700">{log.description || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
