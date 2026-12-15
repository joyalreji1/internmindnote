import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/services/api';
import { Internship, ResumeFile } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { PageHeader, EmptyState } from '@/components/common/UiPrimitives';
import {
  Search,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Sparkles,
  Info,
  Loader2,
} from 'lucide-react';

export const StudentInternshipsPage: React.FC = () => {
  const [internships, setInternships] = useState<Internship[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'FREE' | 'PAID'>('ALL');
  const [selectedInternship, setSelectedInternship] = useState<Internship | null>(null);

  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [resumes, setResumes] = useState<ResumeFile[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<number | undefined>(undefined);
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fetchInternships = async (search?: string, type?: 'ALL' | 'FREE' | 'PAID') => {
    setLoading(true);
    try {
      const activeType = type !== undefined ? type : typeFilter;
      const params: any = { size: 30 };
      if (search) params.query = search;
      if (activeType !== 'ALL') params.internshipType = activeType;

      const res = await api.getInternships(params);
      const list = res.content || res || [];
      setInternships(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load internships:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInternships(query, typeFilter);
  }, [typeFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchInternships(query.trim(), typeFilter);
  };

  const handleOpenApply = async (internship: Internship) => {
    setSelectedInternship(internship);
    setSubmitError(null);
    setSubmitSuccess(false);
    setCoverLetter('');
    setApplyModalOpen(true);

    try {
      const userResumes = await api.getResumes();
      setResumes(userResumes || []);
      const primary = userResumes?.find((r: ResumeFile) => r.isPrimary);
      if (primary) setSelectedResumeId(primary.id);
      else if (userResumes && userResumes.length > 0) setSelectedResumeId(userResumes[0].id);
    } catch {
      // Ignored
    }
  };

  const handleConfirmApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInternship) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      await api.applyForInternship(selectedInternship.id, {
        resumeId: selectedResumeId,
        coverLetter: coverLetter.trim() || undefined,
      });
      setSubmitSuccess(true);
      setTimeout(() => {
        setApplyModalOpen(false);
      }, 1500);
    } catch (err: any) {
      setSubmitError(err.message || 'Application could not be processed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Browse Campus & Industry Internships"
        subtitle="Explore free and paid opportunities with automated eligibility screening"
        icon={Briefcase}
        badge={`${internships.length} Listings`}
      />

      {/* Filter Tabs & Search Bar */}
      <div className="portal-card p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTypeFilter('ALL')}
              className={`portal-btn text-xs ${
                typeFilter === 'ALL' ? 'portal-btn-navy' : 'portal-btn-secondary'
              }`}
            >
              All Internships
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('FREE')}
              className={`portal-btn text-xs ${
                typeFilter === 'FREE'
                  ? 'portal-btn-success'
                  : 'bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>100% Free Internships</span>
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('PAID')}
              className={`portal-btn text-xs ${
                typeFilter === 'PAID'
                  ? 'bg-indigo-600 text-white border border-indigo-700'
                  : 'bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Paid Participation</span>
            </button>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by keywords, title, skills..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="portal-input pl-9"
              />
            </div>
            <button type="submit" className="portal-btn portal-btn-primary shrink-0">
              <Search className="w-4 h-4" />
              <span>Search</span>
            </button>
          </form>
        </div>
      </div>

      {/* Internships Data Table */}
      <div className="portal-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Notice ID</th>
                <th>Internship Title</th>
                <th>Type</th>
                <th>Hiring Company</th>
                <th>Work Mode</th>
                <th>Duration</th>
                <th>Stipend / Fee</th>
                <th>Deadline</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      <span>Loading approved internship listings...</span>
                    </div>
                  </td>
                </tr>
              ) : internships.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <EmptyState
                      icon={Briefcase}
                      title="No internship postings matched your criteria"
                      description="Try changing your keyword search or switching between Free and Paid filters."
                    />
                  </td>
                </tr>
              ) : (
                internships.map((int) => {
                  const isPaid = int.internshipType === 'PAID' || Boolean(int.internshipFee && int.internshipFee > 0);
                  return (
                    <tr key={int.id}>
                      <td className="font-mono text-xs text-slate-500">
                        INT-{String(int.id).padStart(4, '0')}
                      </td>
                      <td className="font-semibold text-navy-900">
                        <Link to={`/internships/${int.id}`} className="hover:text-blue-600 hover:underline">
                          {int.title}
                        </Link>
                      </td>
                      <td>
                        {isPaid ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold text-[11px] rounded-full">
                            Paid · ₹{int.internshipFee}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px] rounded-full">
                            Free
                          </span>
                        )}
                      </td>
                      <td className="font-medium text-slate-700">{int.companyName}</td>
                      <td>
                        <StatusBadge status={int.workMode} size="sm" />
                      </td>
                      <td className="text-slate-600">{int.durationMonths || 3} Months</td>
                      <td>
                        {isPaid ? (
                          <div className="font-mono text-xs">
                            <span className="text-indigo-700 font-bold">Fee: ₹{int.internshipFee}</span>
                            {int.stipendMin ? (
                              <div className="text-[11px] text-emerald-700">
                                Stipend: ₹{int.stipendMin}/mo
                              </div>
                            ) : null}
                          </div>
                        ) : (
                          <span className="font-semibold text-emerald-700 tabular-nums">
                            {int.stipendMin ? `₹${int.stipendMin.toLocaleString()}/mo` : 'Unpaid (Free)'}
                          </span>
                        )}
                      </td>
                      <td className="text-xs text-slate-500 tabular-nums">
                        {int.applicationDeadline ? new Date(int.applicationDeadline).toLocaleDateString() : 'Rolling'}
                      </td>
                      <td className="text-right space-x-2 whitespace-nowrap">
                        <Link
                          to={`/internships/${int.id}`}
                          className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs"
                        >
                          Details
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleOpenApply(int)}
                          className="portal-btn portal-btn-primary py-1 px-2.5 text-xs"
                        >
                          Apply
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Apply Modal */}
      <Modal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        title={selectedInternship ? `Apply: ${selectedInternship.title}` : 'Submit Application'}
        description={`Organization: ${selectedInternship?.companyName}`}
        maxWidth="md"
      >
        {submitSuccess ? (
          <div className="py-8 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            </div>
            <h4 className="text-sm font-bold text-emerald-700">Application Submitted Successfully</h4>
            <p className="text-xs text-slate-600">
              Your application has been registered with {selectedInternship?.companyName}.
            </p>
          </div>
        ) : (
          <form onSubmit={handleConfirmApply} className="space-y-4 text-xs">
            {submitError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            {selectedInternship &&
              (selectedInternship.internshipType === 'PAID' ||
                (selectedInternship.internshipFee && selectedInternship.internshipFee > 0)) && (
                <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-lg space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-navy-900">
                    <Info className="w-4 h-4 text-blue-600" />
                    <span>Important: Application is 100% Free</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    This is a paid internship opportunity (Enrollment Fee: ₹{selectedInternship.internshipFee} INR).{' '}
                    <strong>You do NOT pay anything now.</strong> Fees are only payable after selection.
                  </p>
                </div>
              )}

            <div>
              <label className="portal-label">Select Uploaded PDF Resume</label>
              {resumes.length === 0 ? (
                <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-lg">
                  No uploaded resume found in profile. Please upload one under{' '}
                  <Link to="/student/resume" className="font-bold underline">
                    Resume Manager
                  </Link>
                  .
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
              <label className="portal-label">Statement / Cover Note (Optional)</label>
              <textarea
                rows={3}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Mention coursework, semester, projects, and motivation..."
                className="portal-input"
              />
            </div>

            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setApplyModalOpen(false)}
                className="portal-btn portal-btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="portal-btn portal-btn-primary">
                {submitting ? 'Submitting...' : 'Confirm & Apply'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
