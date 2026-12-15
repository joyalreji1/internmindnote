import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/services/api';
import { Application } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { PageHeader, EmptyState } from '@/components/common/UiPrimitives';
import {
  FileCheck,
  Search,
  AlertTriangle,
  Loader2,
} from 'lucide-react';

export const StudentApplicationsPage: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const res = await api.getMyApplications(0, 50);
      const list = res.content || res || [];
      setApplications(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load applications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleWithdrawClick = (app: Application) => {
    setSelectedApp(app);
    setWithdrawReason('');
    setActionError(null);
    setWithdrawModalOpen(true);
  };

  const handleConfirmWithdraw = async () => {
    if (!selectedApp) return;
    setWithdrawing(true);
    setActionError(null);

    try {
      await api.updateApplicationStatus(selectedApp.id, {
        newStatus: 'WITHDRAWN',
        remarks: withdrawReason.trim() || 'Withdrawn by student candidate',
      });
      setWithdrawModalOpen(false);
      fetchApplications();
    } catch (err: any) {
      setActionError(err.message || 'Failed to withdraw application');
    } finally {
      setWithdrawing(false);
    }
  };

  const filteredApps = applications.filter((app) => {
    const matchesSearch =
      !searchTerm ||
      app.internshipTitle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.companyName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || app.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Submitted Internship Applications"
        subtitle="Track recruitment progress, employer review status, and selection decisions"
        icon={FileCheck}
        badge={`${applications.length} Total`}
      />

      <div className="portal-card p-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by internship title or company name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="portal-input pl-9"
            />
          </div>

          <div className="sm:col-span-4">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="portal-input"
            >
              <option value="">All Application Statuses</option>
              <option value="APPLIED">Applied (Initial)</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="INTERVIEW">Interview Round</option>
              <option value="SELECTED">Selected / Offered</option>
              <option value="REJECTED">Rejected</option>
              <option value="WITHDRAWN">Withdrawn</option>
            </select>
          </div>
        </div>
      </div>

      <div className="portal-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>App ID</th>
                <th>Internship Title</th>
                <th>Hiring Company</th>
                <th>Submission Date</th>
                <th>Current Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      <span>Loading application records...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredApps.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={FileCheck}
                      title="No application records found"
                      description="No submitted applications match your current search or filter."
                      action={
                        <Link to="/student/internships" className="portal-btn portal-btn-primary text-xs">
                          Explore Internships
                        </Link>
                      }
                    />
                  </td>
                </tr>
              ) : (
                filteredApps.map((app) => (
                  <tr key={app.id}>
                    <td className="font-mono text-xs text-slate-500">APP-{String(app.id).padStart(4, '0')}</td>
                    <td className="font-semibold text-navy-900">
                      <Link to={`/student/applications/${app.id}`} className="hover:text-blue-600 hover:underline">
                        {app.internshipTitle}
                      </Link>
                    </td>
                    <td className="font-medium text-slate-700">{app.companyName}</td>
                    <td className="text-xs text-slate-500 tabular-nums">
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </td>
                    <td>
                      <StatusBadge status={app.status} size="sm" />
                    </td>
                    <td className="text-right space-x-2 whitespace-nowrap">
                      <Link
                        to={`/student/applications/${app.id}`}
                        className="portal-btn portal-btn-primary py-1 px-2.5 text-xs"
                      >
                        Track Progress
                      </Link>

                      {app.status === 'APPLIED' && (
                        <button
                          type="button"
                          onClick={() => handleWithdrawClick(app)}
                          className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                        >
                          Withdraw
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={withdrawModalOpen}
        onClose={() => setWithdrawModalOpen(false)}
        title="Withdraw Internship Application"
        description={selectedApp ? `Application: ${selectedApp.internshipTitle} (${selectedApp.companyName})` : ''}
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-lg flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Are you sure you wish to withdraw this application? Once withdrawn, it cannot be reopened.
            </span>
          </div>

          {actionError && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-lg border border-rose-200">
              {actionError}
            </div>
          )}

          <div>
            <label className="portal-label">Reason for Withdrawal (Optional)</label>
            <textarea
              rows={3}
              value={withdrawReason}
              onChange={(e) => setWithdrawReason(e.target.value)}
              placeholder="e.g. Accepted another offer, personal reasons..."
              className="portal-input"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setWithdrawModalOpen(false)}
              className="portal-btn portal-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmWithdraw}
              disabled={withdrawing}
              className="portal-btn portal-btn-danger"
            >
              {withdrawing ? 'Withdrawing...' : 'Confirm Withdrawal'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
