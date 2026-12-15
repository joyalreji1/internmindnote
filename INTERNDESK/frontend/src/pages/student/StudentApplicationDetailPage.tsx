import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '@/services/api';
import { Application, ApplicationStatusHistory, PaymentReceiptResponse } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { RazorpayCheckoutModal } from '@/components/common/RazorpayCheckoutModal';
import { ReceiptModal } from '@/components/common/ReceiptModal';
import { LoadingState, EmptyState } from '@/components/common/UiPrimitives';
import {
  FileText,
  ChevronLeft,
  CheckCircle2,
  AlertCircle,
  History,
  Video,
  CreditCard,
  ShieldCheck,
  Printer,
} from 'lucide-react';

export const StudentApplicationDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [app, setApp] = useState<Application | null>(null);
  const [history, setHistory] = useState<ApplicationStatusHistory[]>([]);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<PaymentReceiptResponse | null>(null);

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

      if (appData.status === 'ENROLLED' || appData.paymentStatus === 'PAID' || appData.paymentStatus === 'SUCCESS') {
        api.getPaymentReceiptByApplication(Number(id))
          .then((r) => setReceiptData(r))
          .catch(() => {});
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load application details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const handlePaymentSuccess = (receipt: PaymentReceiptResponse) => {
    setReceiptData(receipt);
    setReceiptModalOpen(true);
    fetchDetails();
  };

  const handleOpenReceipt = async () => {
    if (receiptData) {
      setReceiptModalOpen(true);
      return;
    }
    if (!app) return;
    try {
      const receipt = await api.getPaymentReceiptByApplication(app.id);
      setReceiptData(receipt);
      setReceiptModalOpen(true);
    } catch (err: any) {
      alert(err.message || 'Payment receipt not found.');
    }
  };

  if (loading) {
    return <LoadingState message="Loading application records..." />;
  }

  if (error || !app) {
    return (
      <div className="max-w-xl mx-auto py-12 space-y-4">
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
          {error || 'Application records could not be retrieved.'}
        </div>
        <Link to="/student/applications" className="inline-flex items-center gap-1 text-xs text-blue-600 font-semibold hover:underline">
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Back to Applications</span>
        </Link>
      </div>
    );
  }

  const isPaidInternship = app.internshipType === 'PAID' || Boolean(app.internshipFee && app.internshipFee > 0);

  const steps = isPaidInternship
    ? [
        { key: 'APPLIED', label: '1. Applied' },
        { key: 'UNDER_REVIEW', label: '2. Under Review' },
        { key: 'SHORTLISTED', label: '3. Shortlisted' },
        { key: 'SELECTED', label: '4. Selected' },
        { key: 'PAYMENT_PENDING', label: '5. Payment' },
        { key: 'ENROLLED', label: '6. Enrolled' },
      ]
    : [
        { key: 'APPLIED', label: '1. Applied' },
        { key: 'UNDER_REVIEW', label: '2. Under Review' },
        { key: 'SHORTLISTED', label: '3. Shortlisted' },
        { key: 'SELECTED', label: '4. Selected' },
        { key: 'ENROLLED', label: '5. Enrolled' },
      ];

  const currentStepIdx = steps.findIndex((s) => s.key === app.status);
  const isTerminal = ['REJECTED', 'WITHDRAWN'].includes(app.status);
  const isSelectedOrPendingPayment =
    app.status === 'SELECTED' || app.status === 'PAYMENT_PENDING';
  const isEnrolled = app.status === 'ENROLLED' || app.paymentStatus === 'SUCCESS';

  return (
    <div className="space-y-5">
      <div>
        <Link
          to="/student/applications"
          className="text-xs text-blue-600 font-semibold hover:underline inline-flex items-center gap-1"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Back to Applications</span>
        </Link>
      </div>

      {/* Header Card */}
      <div className="bg-navy-900 text-white px-6 py-5 rounded-xl border border-navy-800 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-[11px] text-blue-200 font-mono flex flex-wrap items-center gap-2">
            <span>Docket: APP-{String(app.id).padStart(4, '0')}</span>
            <span className="px-2 py-0.5 bg-white/10 rounded-full text-[10px] uppercase font-semibold">
              {isPaidInternship ? `Paid Internship (₹${app.internshipFee})` : 'Free Internship'}
            </span>
          </div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight mt-1">
            {app.internshipTitle}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Employer: <strong className="text-white">{app.companyName}</strong> • Submitted:{' '}
            {new Date(app.appliedAt).toLocaleDateString()}
          </p>
        </div>

        <StatusBadge status={app.status} size="md" />
      </div>

      {/* Payment Action Banner */}
      {isPaidInternship && isSelectedOrPendingPayment && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-5 shadow-card space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-amber-200 pb-3">
            <div className="flex items-center gap-2 text-amber-900">
              <CreditCard className="w-5 h-5 text-amber-700" />
              <h3 className="text-sm font-bold tracking-tight">
                Candidate Selected — Participation Fee Payment Required
              </h3>
            </div>
            <span className="font-mono font-bold text-sm text-emerald-700">
              Fee: ₹{app.internshipFee?.toLocaleString()} INR
            </span>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed">
            Congratulations! <strong>{app.companyName}</strong> has reviewed your application and selected you for the <strong>{app.internshipTitle}</strong> position. Complete the enrollment payment via Razorpay to confirm your internship seat.
          </p>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="text-xs text-slate-600 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Payment is encrypted and backed by institutional verification.</span>
            </div>

            <button
              type="button"
              onClick={() => setCheckoutModalOpen(true)}
              className="portal-btn portal-btn-success"
            >
              <CreditCard className="w-4 h-4" />
              <span>Complete Payment (₹{app.internshipFee?.toLocaleString()})</span>
            </button>
          </div>
        </div>
      )}

      {/* Enrollment Confirmed Banner */}
      {isEnrolled && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-emerald-900">
                Internship Enrollment Confirmed
              </h3>
              <p className="text-xs text-emerald-800/80 mt-0.5">
                Your admission is verified and official payment has been recorded on university servers.
              </p>
            </div>
          </div>

          <button type="button" onClick={handleOpenReceipt} className="portal-btn portal-btn-primary shrink-0">
            <Printer className="w-4 h-4" />
            <span>Official Payment Receipt</span>
          </button>
        </div>
      )}

      {/* Rejection Banner */}
      {app.status === 'REJECTED' && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 shadow-card space-y-1">
          <div className="flex items-center gap-2 text-rose-700 font-bold text-xs uppercase">
            <AlertCircle className="w-4 h-4" />
            <span>Application Evaluation Outcome: Not Selected</span>
          </div>
          <p className="text-xs text-slate-600">
            Employer Feedback:{' '}
            <strong className="text-slate-900">
              {app.rejectionReason || 'Candidate profile did not meet the specific cohort requirements for this cycle.'}
            </strong>
          </p>
        </div>
      )}

      {/* Recruitment Pipeline Progress */}
      <div className="portal-card p-5">
        <h2 className="text-xs font-bold text-navy-900 uppercase tracking-wider border-b border-slate-100 pb-2.5 mb-4">
          Recruitment & Enrollment Pipeline
        </h2>

        {isTerminal ? (
          <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
            Current Application Status:{' '}
            <strong>{app.status === 'WITHDRAWN' ? 'Withdrawn by Student' : 'Application Not Selected'}</strong>
          </div>
        ) : (
          <div
            className={`grid grid-cols-2 sm:grid-cols-3 ${
              steps.length === 6 ? 'lg:grid-cols-6' : 'lg:grid-cols-5'
            } gap-2 text-center`}
          >
            {steps.map((s, idx) => {
              const isPast = currentStepIdx > idx;
              const isCurrent = currentStepIdx === idx;
              return (
                <div
                  key={s.key}
                  className={`p-3 border rounded-lg text-xs transition-all ${
                    isCurrent
                      ? 'bg-navy-900 text-white border-navy-800 font-bold shadow-sm'
                      : isPast
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold'
                      : 'bg-slate-50 text-slate-400 border-slate-200'
                  }`}
                >
                  <div>{s.label}</div>
                  <div className="text-[10px] mt-1 opacity-85">
                    {isCurrent ? 'Current Stage' : isPast ? 'Completed' : 'Pending'}
                  </div>
                </div>
              );
            })}
          </div>
        )}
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
              <div key={iv.id} className="p-4 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 font-semibold text-navy-900">
                  <span className="uppercase tracking-wide">
                    {iv.interviewType || 'Online Interview'}
                  </span>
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
                    <span className="font-semibold text-slate-800 mr-1">Instructions:</span>
                    {iv.interviewerNotes}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detailed Dossier */}
      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub">Application Submission Dossier</div>
        <table className="portal-table">
          <tbody>
            <tr>
              <td className="w-1/4 font-semibold bg-slate-50 text-slate-600">Student Candidate</td>
              <td className="w-1/4 font-medium">{app.studentName || 'Student'}</td>
              <td className="w-1/4 font-semibold bg-slate-50 text-slate-600">Candidate Email</td>
              <td className="w-1/4">{app.studentEmail || 'N/A'}</td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">College / Institute</td>
              <td>{app.studentCollege || 'Engineering College'}</td>
              <td className="font-semibold bg-slate-50 text-slate-600">Degree & Department</td>
              <td>{app.studentDegree || 'B.Tech'} ({app.studentDepartment || 'CSE'})</td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Attached PDF Resume</td>
              <td>
                {app.resumeFilename ? (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-navy-900 font-semibold">
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    {app.resumeFilename}
                  </span>
                ) : (
                  <span className="text-slate-400">Standard Portal Profile</span>
                )}
              </td>
              <td className="font-semibold bg-slate-50 text-slate-600">Eligibility Evaluation</td>
              <td>
                <StatusBadge status={app.eligibilityStatus || 'ELIGIBLE'} size="sm" />
              </td>
            </tr>
            {isPaidInternship && (
              <tr>
                <td className="font-semibold bg-slate-50 text-slate-600">Internship Fee</td>
                <td className="font-mono font-bold text-emerald-700">
                  ₹{app.internshipFee?.toLocaleString()} {app.currency || 'INR'}
                </td>
                <td className="font-semibold bg-slate-50 text-slate-600">Payment Status</td>
                <td>
                  <StatusBadge status={app.paymentStatus || 'PENDING'} size="sm" />
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {app.coverLetter && (
          <div className="p-5 border-t border-slate-200 text-xs">
            <strong className="block text-navy-900 font-bold uppercase tracking-wide mb-1.5">
              Candidate Statement / Cover Note
            </strong>
            <p className="text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 p-3.5 border border-slate-200 rounded-lg">
              {app.coverLetter}
            </p>
          </div>
        )}
      </div>

      {/* Status History */}
      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub flex items-center gap-2">
          <History className="w-4 h-4 text-blue-600" />
          <span>Application State Transition Audit Log</span>
        </div>

        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Previous Stage</th>
                <th>Updated Stage</th>
                <th>Official Remarks / Notes</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={4}>
                    <EmptyState
                      icon={History}
                      title="Initial submission recorded"
                      description="Future stage transitions and remarks will appear here."
                    />
                  </td>
                </tr>
              ) : (
                history.map((h) => (
                  <tr key={h.id}>
                    <td className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {new Date(h.changedAt).toLocaleString()}
                    </td>
                    <td>
                      {h.previousStatus ? <StatusBadge status={h.previousStatus} size="sm" /> : '—'}
                    </td>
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

      <RazorpayCheckoutModal
        isOpen={checkoutModalOpen}
        onClose={() => setCheckoutModalOpen(false)}
        application={app}
        onPaymentSuccess={handlePaymentSuccess}
      />

      <ReceiptModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        receipt={receiptData}
      />
    </div>
  );
};
