import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { Application } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { PageHeader, EmptyState } from '@/components/common/UiPrimitives';
import { FileCheck, FileText, Search, Loader2 } from 'lucide-react';

export const AdminApplicationsPage: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminApplications(statusFilter || undefined, 0, 50);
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
  }, [statusFilter]);

  const filtered = applications.filter((app) => {
    const term = searchTerm.toLowerCase();
    return (
      !term ||
      app.studentName?.toLowerCase().includes(term) ||
      app.companyName?.toLowerCase().includes(term) ||
      app.internshipTitle?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus Internship Applications Ledger"
        subtitle="Complete institutional audit of all student applications submitted across departments"
        icon={FileCheck}
        badge={`${applications.length} Recorded`}
      />

      <div className="portal-card p-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by student candidate name, hiring company, or position..."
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
              <option value="">All Application Stages</option>
              <option value="APPLIED">Applied</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="INTERVIEW">Interview Round</option>
              <option value="SELECTED">Selected</option>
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
                <th>Student Candidate</th>
                <th>College / Department</th>
                <th>Internship Title</th>
                <th>Hiring Company</th>
                <th>Applied Date</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      <span>Retrieving institutional application records...</span>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      icon={FileCheck}
                      title="No application records found"
                      description="No submitted applications match your filter criteria."
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((app) => (
                  <tr key={app.id}>
                    <td className="font-mono text-xs text-slate-500">APP-{String(app.id).padStart(4, '0')}</td>
                    <td className="font-semibold text-navy-900">{app.studentName}</td>
                    <td className="text-slate-600">
                      {app.studentCollege || 'Engineering College'} {app.studentDegree ? `(${app.studentDegree})` : ''}
                    </td>
                    <td className="font-medium text-slate-900">{app.internshipTitle}</td>
                    <td className="text-slate-600">{app.companyName}</td>
                    <td className="text-xs text-slate-500 tabular-nums">
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </td>
                    <td>
                      <StatusBadge status={app.status} size="sm" />
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedApp(app)}
                        className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedApp && (
        <Modal
          isOpen={!!selectedApp}
          onClose={() => setSelectedApp(null)}
          title={`Application Docket: APP-${String(selectedApp.id).padStart(4, '0')}`}
          description={`Position: ${selectedApp.internshipTitle} (${selectedApp.companyName})`}
          maxWidth="md"
        >
          <div className="space-y-4">
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="portal-table">
                <tbody>
                  <tr>
                    <td className="w-1/3 font-semibold bg-slate-50 text-slate-600">Candidate Name</td>
                    <td className="font-semibold text-navy-900">{selectedApp.studentName}</td>
                  </tr>
                  <tr>
                    <td className="font-semibold bg-slate-50 text-slate-600">Contact Email</td>
                    <td>{selectedApp.studentEmail}</td>
                  </tr>
                  <tr>
                    <td className="font-semibold bg-slate-50 text-slate-600">College & Department</td>
                    <td>
                      {selectedApp.studentCollege || 'Engineering College'}{' '}
                      {selectedApp.studentDegree ? `(${selectedApp.studentDegree})` : ''}
                    </td>
                  </tr>
                  <tr>
                    <td className="font-semibold bg-slate-50 text-slate-600">Hiring Organization</td>
                    <td>{selectedApp.companyName}</td>
                  </tr>
                  <tr>
                    <td className="font-semibold bg-slate-50 text-slate-600">Submission Date</td>
                    <td className="tabular-nums">{new Date(selectedApp.appliedAt).toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td className="font-semibold bg-slate-50 text-slate-600">Current Status</td>
                    <td>
                      <StatusBadge status={selectedApp.status} size="sm" />
                    </td>
                  </tr>
                  {selectedApp.resumeFilename && (
                    <tr>
                      <td className="font-semibold bg-slate-50 text-slate-600">Attached PDF Resume</td>
                      <td>
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-navy-900 font-semibold">
                          <FileText className="w-3.5 h-3.5 text-blue-600" />
                          {selectedApp.resumeFilename}
                        </span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {selectedApp.coverLetter && (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                <strong className="block text-navy-900 font-bold mb-1">Applicant Statement</strong>
                <p className="text-slate-700 whitespace-pre-line leading-relaxed">{selectedApp.coverLetter}</p>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="portal-btn portal-btn-primary"
              >
                Close Docket
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
