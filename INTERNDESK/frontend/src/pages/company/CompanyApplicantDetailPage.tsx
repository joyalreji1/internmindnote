import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '@/services/api';
import { Application, ApplicationStatus, ApplicationStatusHistory } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { LoadingState, EmptyState } from '@/components/common/UiPrimitives';
import {
  FileText,
  ChevronLeft,
  History,
  Video,
  Download,
} from 'lucide-react';

export const CompanyApplicantDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [app, setApp] = useState<Application | null>(null);
  const [history, setHistory] = useState<ApplicationStatusHistory[]>([]);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<ApplicationStatus>('SHORTLISTED');
  const [remarks, setRemarks] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchDetails = async () => {
    try {
      if (!id) return;
      const [appData, historyData, interviewData] = await Promise.all([
        api.getApplication(Number(id)),
        api.getApplicationHistory(Number(id)),
        api.getInterviews(Number(id)).catch(() => []),
      ]);
      setApp(appData);
      setHistory(Array.isArray(historyData) ? historyData : []);
      setInterviews(Array.isArray(interviewData) ? interviewData : []);
    } catch (err: any) {
      setError(err.message || 'Failed to load applicant details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const handleOpenStatusModal = (status: ApplicationStatus) => {
    setTargetStatus(status);
    setRemarks('');
    setMeetingLink('');
    setScheduledAt('');
    setActionError(null);
    setModalOpen(true);
  };

  const handleConfirmStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app) return;
    setUpdating(true);
    setActionError(null);

    try {
      await api.updateApplicationStatus(app.id, {
        newStatus: targetStatus,
        remarks: remarks.trim() || undefined,
      });

      if (targetStatus === 'INTERVIEW' && scheduledAt) {
        try {
          await api.scheduleInterview(app.id, {
            scheduledAt,
            meetingLink: meetingLink.trim() || undefined,
            interviewerNotes: remarks.trim() || undefined,
            interviewType: 'ONLINE',
          });
        } catch (e) {
          console.warn('Interview scheduling notice:', e);
        }
      }

      setModalOpen(false);
      fetchDetails();
    } catch (err: any) {
      setActionError(err.message || 'Status transition failed.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <LoadingState message="Loading applicant dossier..." />;
  }

  if (error || !app) {
    return (
      <div className="max-w-xl mx-auto py-12 space-y-4">
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
          {error || 'Applicant records not found.'}
        </div>
        <Link to="/company/applicants" className="inline-flex items-center gap-1 text-xs text-blue-600 font-semibold hover:underline">
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Back to Applicants</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          to="/company/applicants"
          className="text-xs text-blue-600 font-semibold hover:underline inline-flex items-center gap-1"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Back to Candidate Pipeline</span>
        </Link>
      </div>

      {/* Header Card */}
      <div className="bg-navy-900 text-white px-6 py-5 rounded-xl border border-navy-800 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-[11px] text-blue-200 font-mono">
            Candidate Application Docket: APP-{String(app.id).padStart(4, '0')}
          </div>
          <h1 className="text-xl font-bold tracking-tight mt-0.5">{app.studentName}</h1>
          <p className="text-xs text-slate-300 mt-1">
            Applied for: <strong className="text-white">{app.internshipTitle}</strong> • Submitted:{' '}
            {new Date(app.appliedAt).toLocaleDateString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={app.status} size="md" />

          {app.status === 'APPLIED' && (
            <button onClick={() => handleOpenStatusModal('UNDER_REVIEW')} className="portal-btn portal-btn-primary text-xs">
              Start Review
            </button>
          )}

          {app.status === 'UNDER_REVIEW' && (
            <>
              <button onClick={() => handleOpenStatusModal('SHORTLISTED')} className="portal-btn portal-btn-primary text-xs">
                Shortlist Candidate
              </button>
              <button onClick={() => handleOpenStatusModal('REJECTED')} className="portal-btn portal-btn-danger text-xs">
                Reject
              </button>
            </>
          )}

          {app.status === 'SHORTLISTED' && (
            <>
              <button onClick={() => handleOpenStatusModal('INTERVIEW')} className="portal-btn portal-btn-primary text-xs">
                Schedule Interview
              </button>
              <button onClick={() => handleOpenStatusModal('REJECTED')} className="portal-btn portal-btn-danger text-xs">
                Reject
              </button>
            </>
          )}

          {app.status === 'INTERVIEW' && (
            <>
              <button onClick={() => handleOpenStatusModal('SELECTED')} className="portal-btn portal-btn-success text-xs">
                Extend Offer (Select)
              </button>
              <button onClick={() => handleOpenStatusModal('REJECTED')} className="portal-btn portal-btn-danger text-xs">
                Reject
              </button>
            </>
          )}
        </div>
      </div>

      {/* Scheduled Interviews */}
      {interviews.length > 0 && (
        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub flex items-center gap-2">
            <Video className="w-4 h-4 text-blue-600" />
            <span>Scheduled Interview Sessions</span>
          </div>
          <div className="p-5 space-y-3">
            {interviews.map((iv) => (
              <div key={iv.id} className="p-4 bg-blue-50/70 border border-blue-200 rounded-xl space-y-1.5 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 font-semibold text-navy-900">
                  <span className="uppercase">{iv.interviewType || 'Online Interview'}</span>
                  <span className="font-mono text-slate-700">
                    {iv.scheduledAt ? new Date(iv.scheduledAt).toLocaleString() : 'TBD'}
                  </span>
                </div>
                {iv.meetingLink && (
                  <div>
                    <span className="font-semibold text-slate-700 mr-2">Meeting Link:</span>
                    <a
                      href={iv.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 font-semibold hover:underline break-all"
                    >
                      {iv.meetingLink}
                    </a>
                  </div>
                )}
                {iv.interviewerNotes && (
                  <div className="text-slate-600">
                    <span className="font-semibold text-slate-800 mr-1">Notes:</span>
                    {iv.interviewerNotes}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Candidate Academic Dossier */}
      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub">Candidate Academic & Contact Profile</div>
        <table className="portal-table">
          <tbody>
            <tr>
              <td className="w-1/4 font-semibold bg-slate-50 text-slate-600">Full Name</td>
              <td className="w-1/4 font-semibold text-navy-900">{app.studentName}</td>
              <td className="w-1/4 font-semibold bg-slate-50 text-slate-600">Registered Email</td>
              <td className="w-1/4">
                <a href={`mailto:${app.studentEmail}`} className="text-blue-600 hover:underline font-mono text-xs">
                  {app.studentEmail}
                </a>
              </td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Registration Number</td>
              <td className="font-mono text-xs">{app.studentRegistrationNumber || 'KTU/2026/01'}</td>
              <td className="font-semibold bg-slate-50 text-slate-600">College / Institution</td>
              <td>{app.studentCollege || 'Engineering College'}</td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Degree & Department</td>
              <td>{app.studentDegree || 'B.Tech'} ({app.studentDepartment || 'Computer Science'})</td>
              <td className="font-semibold bg-slate-50 text-slate-600">Semester & CGPA</td>
              <td>
                Semester {app.studentCurrentSemester || 7} •{' '}
                <strong className="text-emerald-700">
                  CGPA {app.studentCgpa ? Number(app.studentCgpa).toFixed(2) : '8.50'}
                </strong>
              </td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Technical Skills</td>
              <td colSpan={3}>
                <span className="text-xs text-slate-700">
                  {app.studentSkills || 'Java, Spring Boot, MySQL, React, REST APIs'}
                </span>
              </td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Attached PDF Resume</td>
              <td colSpan={3}>
                {app.resumeFilename ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-navy-900 font-semibold">
                      <FileText className="w-4 h-4 text-blue-600" />
                      {app.resumeFilename}
                    </span>
                    <button
                      type="button"
                      onClick={() => api.downloadApplicationResume(app.id, app.resumeFilename || 'resume.pdf')}
                      className="portal-btn portal-btn-primary py-1.5 px-3 text-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF Resume</span>
                    </button>
                  </div>
                ) : (
                  <span className="text-slate-400">Standard Portal Profile Provided (No Separate PDF Attached)</span>
                )}
              </td>
            </tr>
          </tbody>
        </table>

        {app.coverLetter && (
          <div className="p-5 border-t border-slate-200 text-xs">
            <strong className="block font-bold text-navy-900 uppercase tracking-wide mb-1.5">
              Applicant Statement / Cover Note
            </strong>
            <div className="bg-slate-50 p-3.5 border border-slate-200 rounded-lg text-slate-700 whitespace-pre-line leading-relaxed">
              {app.coverLetter}
            </div>
          </div>
        )}
      </div>

      {/* Audit Log */}
      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub flex items-center gap-2">
          <History className="w-4 h-4 text-blue-600" />
          <span>Stage Transition Audit Log</span>
        </div>

        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Previous Stage</th>
                <th>Updated Stage</th>
                <th>Recruiter Remarks / Reason</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={4}>
                    <EmptyState
                      icon={History}
                      title="Initial application recorded"
                      description="Stage transition history will populate as the application advances."
                    />
                  </td>
                </tr>
              ) : (
                history.map((h) => (
                  <tr key={h.id}>
                    <td className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {new Date(h.changedAt).toLocaleString()}
                    </td>
                    <td>{h.previousStatus ? <StatusBadge status={h.previousStatus} size="sm" /> : '—'}</td>
                    <td>
                      <StatusBadge status={h.newStatus} size="sm" />
                    </td>
                    <td className="text-xs text-slate-700">{h.remarks || 'Stage transitioned'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Confirm Stage Transition: ${targetStatus.replace(/_/g, ' ')}`}
        description={`Applicant: ${app.studentName}`}
        maxWidth="sm"
      >
        <form onSubmit={handleConfirmStatus} className="space-y-4">
          {actionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
              {actionError}
            </div>
          )}

          <div>
            <label className="portal-label">Recruiter Remarks / Notes</label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Enter official evaluation notes..."
              className="portal-input"
            />
          </div>

          {targetStatus === 'INTERVIEW' && (
            <div className="space-y-3 p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl text-xs">
              <div className="font-bold text-navy-900 uppercase tracking-wide">
                Schedule Interview Slot
              </div>
              <div>
                <label className="portal-label">Interview Date & Time *</label>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="portal-input"
                  required
                />
              </div>
              <div>
                <label className="portal-label">Meeting URL (Google Meet / Zoom / Teams)</label>
                <input
                  type="url"
                  value={meetingLink}
                  onChange={(e) => setMeetingLink(e.target.value)}
                  placeholder="https://meet.google.com/xyz-abc-def"
                  className="portal-input"
                />
              </div>
            </div>
          )}

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
            <button type="button" onClick={() => setModalOpen(false)} className="portal-btn portal-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={updating} className="portal-btn portal-btn-primary">
              {updating ? 'Recording...' : 'Confirm Update'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
