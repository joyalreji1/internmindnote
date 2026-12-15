import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { Internship, ResumeFile, EligibilityEvaluationResult } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { LoadingState } from '@/components/common/UiPrimitives';
import {
  MapPin,
  CheckCircle2,
  AlertCircle,
  Send,
  ChevronLeft,
  CreditCard,
  ShieldCheck,
  Check,
  X,
  Building2,
} from 'lucide-react';

export const InternshipDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated, isStudent } = useAuth();
  const navigate = useNavigate();

  const [internship, setInternship] = useState<Internship | null>(null);
  const [eligibility, setEligibility] = useState<EligibilityEvaluationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [resumes, setResumes] = useState<ResumeFile[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<number | undefined>(undefined);
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        if (!id) return;
        const data = await api.getInternship(Number(id));
        setInternship(data);

        if (isAuthenticated && isStudent) {
          api.evaluateEligibility(Number(id))
            .then((res) => setEligibility(res))
            .catch(() => {});
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load internship details');
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id, isAuthenticated, isStudent]);

  const handleOpenApplyModal = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/internships/${id}` } });
      return;
    }
    if (!isStudent) {
      setSubmitError('Only registered student accounts can submit internship applications.');
      setIsApplyModalOpen(true);
      return;
    }

    setIsApplyModalOpen(true);
    setSubmitError(null);
    setSubmitSuccess(false);

    try {
      const userResumes = await api.getResumes();
      setResumes(userResumes || []);
      const primary = userResumes?.find((r: ResumeFile) => r.isPrimary);
      if (primary) {
        setSelectedResumeId(primary.id);
      } else if (userResumes && userResumes.length > 0) {
        setSelectedResumeId(userResumes[0].id);
      }
    } catch (err) {
      console.warn('Could not pre-fetch student resumes:', err);
    }
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!internship) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      await api.applyForInternship(internship.id, {
        resumeId: selectedResumeId,
        coverLetter: coverLetter.trim() || undefined,
      });
      setSubmitSuccess(true);
      setTimeout(() => {
        setIsApplyModalOpen(false);
        navigate('/student/applications');
      }, 1500);
    } catch (err: any) {
      setSubmitError(err.message || 'Application submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <LoadingState message="Loading internship details..." />
      </div>
    );
  }

  if (error || !internship) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
          {error || 'Internship not found.'}
        </div>
        <Link to="/internships" className="inline-flex items-center gap-1 text-xs text-blue-600 font-semibold hover:underline">
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Back to Internship Listings</span>
        </Link>
      </div>
    );
  }

  const isPaid = internship.internshipType === 'PAID' || Boolean(internship.internshipFee && internship.internshipFee > 0);

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-5">
        <div>
          <Link
            to="/internships"
            className="text-xs text-blue-600 font-semibold hover:underline inline-flex items-center gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Back to All Internships</span>
          </Link>
        </div>

        {/* Navy Header Card */}
        <div className="bg-navy-900 text-white px-6 py-5 rounded-xl border border-navy-800 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-blue-200 font-mono uppercase bg-white/10 px-2 py-0.5 rounded">
                INT-{String(internship.id).padStart(4, '0')}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full font-semibold text-[11px] uppercase tracking-wide ${
                  isPaid
                    ? 'bg-indigo-500/25 text-indigo-100 border border-indigo-400/40'
                    : 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/40'
                }`}
              >
                {isPaid ? `Paid Participation (₹${internship.internshipFee})` : '100% Free Internship'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              {internship.title}
            </h1>
            <div className="text-xs text-slate-300 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1 font-medium text-white">
                <Building2 className="w-3.5 h-3.5 text-blue-300" />
                {internship.companyName}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-blue-300" />
                {internship.location}
              </span>
            </div>
          </div>

          <button
            onClick={handleOpenApplyModal}
            className="portal-btn bg-white text-navy-900 hover:bg-blue-50 border border-white px-5 py-2.5 text-xs font-bold shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Apply for Internship</span>
          </button>
        </div>

        {/* Paid Internship Notice */}
        {isPaid && (
          <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-1.5 shadow-card">
            <div className="flex items-center gap-2 text-indigo-900 font-bold text-xs uppercase tracking-wide">
              <CreditCard className="w-4 h-4 text-indigo-600" />
              <span>Paid Internship Participation & Payment Workflow</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              <strong>No upfront payment required:</strong> Submitting an application is <strong>100% free</strong>. The participation fee of{' '}
              <strong className="text-indigo-800">₹{internship.internshipFee?.toLocaleString()} {internship.currency || 'INR'}</strong> is payable <em>only after</em> {internship.companyName} reviews your profile and issues an official selection offer.
            </p>
            {internship.refundPolicy && (
              <p className="text-[11px] text-slate-600 pt-0.5">
                <strong>Refund & Cancellation Policy:</strong> {internship.refundPolicy}
              </p>
            )}
          </div>
        )}

        {/* Automated Eligibility Evaluation */}
        {isAuthenticated && isStudent && eligibility && (
          <div className="portal-card overflow-hidden">
            <div className="portal-header-sub flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>Automated Academic Eligibility Screening</span>
              </div>
              <StatusBadge status={eligibility.status} size="sm" />
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-600">{eligibility.summary}</p>

              {(() => {
                const checksList = eligibility.checks || eligibility.criteriaChecks || [];
                if (checksList.length === 0) return null;
                return (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="portal-table">
                    <thead>
                      <tr>
                        <th>Eligibility Parameter</th>
                        <th>Required Criteria</th>
                        <th>Your Profile</th>
                        <th className="text-center">Evaluation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {checksList.map((c, idx) => (
                        <tr key={idx}>
                          <td className="font-semibold text-slate-900">{c.criterion || c.criterionName}</td>
                          <td className="text-slate-600">{c.requiredValue}</td>
                          <td className="font-medium text-navy-900">{c.actualValue || c.studentValue || 'Not Set'}</td>
                          <td className="text-center">
                            {c.satisfied ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full font-semibold text-[11px]">
                                <Check className="w-3 h-3" /> Met
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-full font-semibold text-[11px]">
                                <X className="w-3 h-3" /> Unmet
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                );
              })()}

              {!eligibility.eligible && eligibility.unmetCriteria && eligibility.unmetCriteria.length > 0 && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg space-y-1">
                  <strong>Unsatisfied Mandatory Requirements:</strong>
                  <ul className="list-disc list-inside space-y-0.5 pt-1">
                    {eligibility.unmetCriteria.map((u, i) => (
                      <li key={i}>{u}</li>
                    ))}
                  </ul>
                  <p className="pt-1 text-[11px] text-slate-600">
                    Update your academic profile, semester, or uploaded resume in your Student Portal to satisfy these criteria.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Key Parameters Card */}
        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub">Key Employment & Eligibility Parameters</div>
          <table className="portal-table">
            <tbody>
              <tr>
                <td className="w-1/4 font-semibold bg-slate-50 text-slate-600">Hiring Organization</td>
                <td className="w-1/4 font-semibold text-navy-900">{internship.companyName}</td>
                <td className="w-1/4 font-semibold bg-slate-50 text-slate-600">Work Mode</td>
                <td className="w-1/4">
                  <StatusBadge status={internship.workMode} size="sm" />
                </td>
              </tr>
              <tr>
                <td className="font-semibold bg-slate-50 text-slate-600">Location</td>
                <td>{internship.location}</td>
                <td className="font-semibold bg-slate-50 text-slate-600">Duration</td>
                <td>{internship.durationMonths} Months</td>
              </tr>
              <tr>
                <td className="font-semibold bg-slate-50 text-slate-600">
                  {isPaid ? 'Internship Fee (INR)' : 'Monthly Stipend'}
                </td>
                <td className="font-bold text-emerald-700">
                  {isPaid
                    ? `₹${internship.internshipFee?.toLocaleString()} Participation Fee`
                    : internship.stipendMin
                    ? `₹${internship.stipendMin.toLocaleString()} / Month`
                    : 'Unpaid (No Fee)'}
                </td>
                <td className="font-semibold bg-slate-50 text-slate-600">Vacancies</td>
                <td>{internship.openings || 1} Positions</td>
              </tr>
              <tr>
                <td className="font-semibold bg-slate-50 text-slate-600">Application Deadline</td>
                <td className="text-rose-600 font-semibold">
                  {internship.applicationDeadline
                    ? new Date(internship.applicationDeadline).toLocaleDateString()
                    : 'Open until filled'}
                </td>
                <td className="font-semibold bg-slate-50 text-slate-600">Current Status</td>
                <td>
                  <StatusBadge status={internship.status} size="sm" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-2 space-y-5">
            <div className="portal-card p-5 space-y-2.5">
              <h2 className="text-sm font-bold text-navy-900 border-b border-slate-100 pb-2">
                Internship Overview & Objectives
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {internship.description}
              </p>
            </div>

            {internship.responsibilities && (
              <div className="portal-card p-5 space-y-2.5">
                <h2 className="text-sm font-bold text-navy-900 border-b border-slate-100 pb-2">
                  Key Responsibilities & Deliverables
                </h2>
                <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {internship.responsibilities}
                </div>
              </div>
            )}

            {internship.eligibilityCriteria && (
              <div className="portal-card p-5 space-y-2.5">
                <h2 className="text-sm font-bold text-navy-900 border-b border-slate-100 pb-2">
                  Eligibility & Candidate Requirements
                </h2>
                <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {internship.eligibilityCriteria}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-5">
            <div className="portal-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-navy-900 border-b border-slate-100 pb-2">
                Required Technical Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {internship.skills && internship.skills.length > 0 ? (
                  internship.skills.map((s: any, idx: number) => {
                    const skillText =
                      typeof s === 'string' ? s : s?.skillName || s?.name || JSON.stringify(s);
                    return (
                      <span
                        key={idx}
                        className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold"
                      >
                        {skillText}
                      </span>
                    );
                  })
                ) : (
                  <span className="text-xs text-slate-500">General engineering skills required</span>
                )}
              </div>
            </div>

            <div className="portal-card p-5 space-y-3">
              <h3 className="text-sm font-bold text-navy-900 border-b border-slate-100 pb-2">
                Application Action
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Verify your student academic profile and primary PDF resume before submitting your application.
              </p>
              <button onClick={handleOpenApplyModal} className="portal-btn portal-btn-primary w-full py-2.5">
                <Send className="w-3.5 h-3.5" />
                <span>Submit Application Now</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Application Modal */}
      <Modal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        title={`Apply: ${internship.title}`}
        description={`Organization: ${internship.companyName}`}
        maxWidth="md"
      >
        {submitSuccess ? (
          <div className="py-8 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            </div>
            <h4 className="text-sm font-bold text-emerald-700">Application Submitted Successfully</h4>
            <p className="text-xs text-slate-600">
              Your application has been registered. Redirecting to application tracking...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmitApplication} className="space-y-4">
            {submitError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            {!isStudent && isAuthenticated ? (
              <p className="text-xs text-rose-600">
                Your current account is registered as a {user?.role}. Only students can apply for internships.
              </p>
            ) : (
              <>
                {isPaid && (
                  <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-lg text-xs space-y-1">
                    <strong className="text-indigo-900 block uppercase tracking-wide">
                      Participation Fee: ₹{internship.internshipFee} INR
                    </strong>
                    <p className="text-slate-600">
                      No fee is charged upon submitting this application. You will only pay if you are selected by {internship.companyName}.
                    </p>
                  </div>
                )}

                <div>
                  <label className="portal-label">Select Uploaded PDF Resume</label>
                  {resumes.length === 0 ? (
                    <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-lg">
                      You have not uploaded any PDF resume yet.{' '}
                      <Link to="/student/resume" className="font-bold underline">
                        Upload Resume in Student Portal
                      </Link>{' '}
                      or proceed with your standard profile application.
                    </div>
                  ) : (
                    <select
                      value={selectedResumeId || ''}
                      onChange={(e) => setSelectedResumeId(Number(e.target.value))}
                      className="portal-input"
                    >
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.originalFilename} {r.isPrimary ? '(Primary Resume)' : ''}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="portal-label">Candidate Statement / Cover Note (Optional)</label>
                  <textarea
                    rows={4}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder="Briefly state your relevant coursework, semester, projects, and motivation..."
                    className="portal-input"
                  />
                </div>

                <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setIsApplyModalOpen(false)}
                    className="portal-btn portal-btn-secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="portal-btn portal-btn-primary">
                    {submitting ? 'Submitting...' : 'Confirm & Apply'}
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </Modal>
    </div>
  );
};
