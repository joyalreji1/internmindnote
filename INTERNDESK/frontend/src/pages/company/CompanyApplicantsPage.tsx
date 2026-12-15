import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '@/services/api';
import { Application, ApplicationStatus } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { PageHeader, EmptyState } from '@/components/common/UiPrimitives';
import {
  Users,
  Search,
  AlertCircle,
  Download,
  CreditCard,
  Loader2,
} from 'lucide-react';

export const CompanyApplicantsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [targetStatus, setTargetStatus] = useState<ApplicationStatus>('SHORTLISTED');
  const [remarks, setRemarks] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const internshipId = searchParams.get('internshipId')
    ? Number(searchParams.get('internshipId'))
    : undefined;

  const fetchApplicants = async () => {
    setLoading(true);
    try {
      const res = await api.getCompanyApplications(internshipId, 0, 50);
      const list = res.content || res || [];
      setApplications(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load company applicants:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplicants();
  }, [internshipId]);

  const handleOpenActionModal = (app: Application, nextStatus: ApplicationStatus) => {
    setSelectedApp(app);
    setTargetStatus(nextStatus);
    setRemarks('');
    setRejectionReason('');
    setActionError(null);
    setModalOpen(true);
  };

  const handleConfirmStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;
    setUpdating(true);
    setActionError(null);

    try {
      await api.updateApplicationStatus(selectedApp.id, {
        newStatus: targetStatus,
        remarks: remarks.trim() || undefined,
        rejectionReason: targetStatus === 'REJECTED' ? rejectionReason.trim() : undefined,
      });
      setModalOpen(false);
      fetchApplicants();
    } catch (err: any) {
      setActionError(err.message || 'Failed to update application status.');
    } finally {
      setUpdating(false);
    }
  };

  const handleDownloadResume = async (app: Application) => {
    try {
      await api.downloadApplicationResume(app.id, app.resumeFilename || `resume_student_${app.studentId}.pdf`);
    } catch (err: any) {
      alert(err.message || 'Failed to download resume file.');
    }
  };

  const filtered = applications.filter((app) => {
    const matchesSearch =
      !searchTerm ||
      app.studentName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.internshipTitle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.studentDepartment?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.studentRegistrationNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || app.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Applicant Review & Recruitment Pipeline"
        subtitle="Screen candidates, inspect academic eligibility, manage interviews, and select interns"
        icon={Users}
        badge={`${filtered.length} Candidates`}
      />

      <div className="portal-card p-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by student name, roll number, department, or internship title..."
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
              <option value="">All Recruitment Stages</option>
              <option value="APPLIED">Applied (Awaiting Review)</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="INTERVIEW">Interview Scheduled</option>
              <option value="SELECTED">Selected / Offered</option>
              <option value="PAYMENT_PENDING">Payment Pending</option>
              <option value="ENROLLED">Enrolled (Fee Settled)</option>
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
                <th>Candidate Name</th>
                <th>Department</th>
                <th className="text-center">Sem</th>
                <th className="text-center">CGPA</th>
                <th>Internship</th>
                <th>Eligibility</th>
                <th className="text-center">Resume</th>
                <th>Payment</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      <span>Retrieving candidate applications...</span>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={11}>
                    <EmptyState
                      icon={Users}
                      title="No applicant records found"
                      description="No candidates match your current search or recruitment stage filter."
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((app) => {
                  const isPaid = app.internshipType === 'PAID' || Boolean(app.internshipFee && app.internshipFee > 0);
                  return (
                    <tr key={app.id}>
                      <td className="font-mono text-xs text-slate-500">
                        APP-{String(app.id).padStart(4, '0')}
                      </td>
                      <td>
                        <Link to={`/company/applicants/${app.id}`} className="font-semibold text-navy-900 hover:text-blue-600 hover:underline">
                          {app.studentName}
                        </Link>
                        <div className="text-[11px] text-slate-500">{app.studentEmail}</div>
                      </td>
                      <td className="text-slate-600">{app.studentDepartment || 'Computer Science'}</td>
                      <td className="text-center font-semibold tabular-nums">{app.studentCurrentSemester || 7}</td>
                      <td className="text-center font-bold text-emerald-700 tabular-nums">
                        {app.studentCgpa ? Number(app.studentCgpa).toFixed(2) : '8.50'}
                      </td>
                      <td className="font-medium text-slate-800 max-w-[160px] truncate" title={app.internshipTitle}>
                        {app.internshipTitle}
                      </td>
                      <td>
                        <StatusBadge status={app.eligibilityStatus || 'ELIGIBLE'} size="sm" />
                      </td>
                      <td className="text-center whitespace-nowrap">
                        {app.resumeFilename ? (
                          <button
                            type="button"
                            onClick={() => handleDownloadResume(app)}
                            className="portal-btn portal-btn-secondary py-1 px-2 text-xs text-blue-700"
                            title="Download Student PDF Resume"
                          >
                            <Download className="w-3 h-3" />
                            <span>PDF</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Profile</span>
                        )}
                      </td>
                      <td>
                        {isPaid ? (
                          <StatusBadge status={app.paymentStatus || 'PENDING'} size="sm" />
                        ) : (
                          <span className="text-[11px] text-slate-400 uppercase font-mono">Free</span>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={app.status} size="sm" />
                      </td>
                      <td className="text-right space-x-1.5 whitespace-nowrap">
                        <Link
                          to={`/company/applicants/${app.id}`}
                          className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs"
                        >
                          Dossier
                        </Link>

                        {app.status === 'APPLIED' && (
                          <button
                            type="button"
                            onClick={() => handleOpenActionModal(app, 'UNDER_REVIEW')}
                            className="portal-btn portal-btn-primary py-1 px-2.5 text-xs"
                          >
                            Review
                          </button>
                        )}

                        {app.status === 'UNDER_REVIEW' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenActionModal(app, 'SHORTLISTED')}
                              className="portal-btn portal-btn-primary py-1 px-2.5 text-xs"
                            >
                              Shortlist
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenActionModal(app, 'REJECTED')}
                              className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs text-rose-600 hover:bg-rose-50"
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {app.status === 'SHORTLISTED' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenActionModal(app, 'INTERVIEW')}
                              className="portal-btn portal-btn-primary py-1 px-2.5 text-xs"
                            >
                              Interview
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenActionModal(app, 'SELECTED')}
                              className="portal-btn portal-btn-success py-1 px-2.5 text-xs"
                            >
                              Select
                            </button>
                          </>
                        )}

                        {app.status === 'INTERVIEW' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenActionModal(app, 'SELECTED')}
                              className="portal-btn portal-btn-success py-1 px-2.5 text-xs"
                            >
                              Select
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenActionModal(app, 'REJECTED')}
                              className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs text-rose-600 hover:bg-rose-50"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Confirm Candidate Decision: ${targetStatus.replace(/_/g, ' ')}`}
        description={`Applicant: ${selectedApp?.studentName || ''}`}
        maxWidth="sm"
      >
        <form onSubmit={handleConfirmStatusChange} className="space-y-4 text-xs">
          {actionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{actionError}</span>
            </div>
          )}

          {targetStatus === 'SELECTED' &&
            (selectedApp?.internshipType === 'PAID' ||
              (selectedApp?.internshipFee && selectedApp?.internshipFee > 0)) && (
              <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-lg space-y-1">
                <div className="font-bold text-navy-900 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  <span>Selection for Paid Internship</span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  Selecting this candidate will notify the student and prompt them to pay ₹{selectedApp?.internshipFee} INR via Razorpay to confirm enrollment.
                </p>
              </div>
            )}

          {targetStatus === 'REJECTED' && (
            <div>
              <label className="portal-label">
                Feedback / Reason for Rejection <span className="text-rose-600">*</span>
              </label>
              <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="State clear feedback or criteria that were not satisfied..."
                required
                className="portal-input"
              />
            </div>
          )}

          <div>
            <label className="portal-label">Internal Recruiter Notes / Remarks</label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional administrative or committee notes..."
              className="portal-input"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
            <button type="button" onClick={() => setModalOpen(false)} className="portal-btn portal-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={updating} className="portal-btn portal-btn-primary">
              {updating ? 'Updating...' : 'Confirm Decision'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
