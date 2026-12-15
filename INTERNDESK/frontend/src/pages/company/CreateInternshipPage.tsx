import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '@/services/api';
import { PageHeader } from '@/components/common/UiPrimitives';
import {
  ChevronLeft,
  Save,
  AlertCircle,
  Sparkles,
  CreditCard,
  ShieldCheck,
  PlusCircle,
} from 'lucide-react';

export const CreateInternshipPage: React.FC = () => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Software Development');
  const [workMode, setWorkMode] = useState('HYBRID');
  const [internshipType, setInternshipType] = useState<'FREE' | 'PAID'>('FREE');
  const [location, setLocation] = useState('Thiruvananthapuram, Kerala');
  const [durationMonths, setDurationMonths] = useState<number | ''>(3);
  const [openings, setOpenings] = useState<number | ''>(2);

  const [internshipFee, setInternshipFee] = useState<number | ''>(2500);
  const [currency] = useState('INR');
  const [refundPolicy, setRefundPolicy] = useState(
    'Full refund if cancelled before program commencement; 50% within first week; non-refundable thereafter.'
  );
  const [paymentDeadline, setPaymentDeadline] = useState(
    new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  const [hasStipend] = useState(true);
  const [stipendMin, setStipendMin] = useState<number | ''>(15000);
  const [stipendMax] = useState<number | ''>(20000);

  const [minimumCgpa, setMinimumCgpa] = useState<number | ''>(7.0);
  const [minimumPercentage, setMinimumPercentage] = useState<number | ''>(65);
  const [eligibleDegrees, setEligibleDegrees] = useState('B.Tech, M.Tech, MCA, BCA');
  const [eligibleDepartments, setEligibleDepartments] = useState('Computer Science, Information Technology, Electronics');
  const [eligibleSemesters, setEligibleSemesters] = useState('5, 6, 7, 8');
  const [requiredSkills, setRequiredSkills] = useState('Java, Spring Boot, React, MySQL');
  const [requiredCertifications] = useState('');
  const [resumeRequired, setResumeRequired] = useState(true);
  const [academicDocsRequired] = useState('College ID Card, Consolidated Grade Card');
  const [additionalConditions] = useState('No active backlogs allowed at the time of joining');

  const [applicationDeadline, setApplicationDeadline] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [description, setDescription] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [eligibilityCriteria] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setErrorMsg('Title and description are required.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const skills = requiredSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((skillName) => ({ skillName, isRequired: true }));

    const eligibilityPayload = {
      minimumCgpa: minimumCgpa !== '' ? Number(minimumCgpa) : undefined,
      minimumPercentage: minimumPercentage !== '' ? Number(minimumPercentage) : undefined,
      eligibleDegrees: eligibleDegrees.trim() || undefined,
      eligibleDepartments: eligibleDepartments.trim() || undefined,
      eligibleSemesters: eligibleSemesters.trim() || undefined,
      minimumSemester: 5,
      requiredSkills: requiredSkills.trim() || undefined,
      requiredCertifications: requiredCertifications.trim() || undefined,
      resumeRequired,
      academicDocumentRequirements: academicDocsRequired.trim() || undefined,
      additionalConditions: additionalConditions.trim() || undefined,
    };

    try {
      await api.createInternship({
        title: title.trim(),
        category,
        workMode,
        internshipType,
        location: location.trim(),
        durationMonths: durationMonths !== '' ? Number(durationMonths) : 3,
        openings: openings !== '' ? Number(openings) : 1,
        isPaid: hasStipend,
        stipendMin: hasStipend && stipendMin !== '' ? Number(stipendMin) : 0,
        stipendMax: hasStipend && stipendMax !== '' ? Number(stipendMax) : 0,
        internshipFee: internshipType === 'PAID' && internshipFee !== '' ? Number(internshipFee) : 0,
        currency: internshipType === 'PAID' ? currency : 'INR',
        refundPolicy: internshipType === 'PAID' ? refundPolicy.trim() : undefined,
        paymentDeadline: internshipType === 'PAID' ? paymentDeadline : undefined,
        minimumCgpa: minimumCgpa !== '' ? Number(minimumCgpa) : undefined,
        minimumSemester: 5,
        applicationDeadline,
        description: description.trim(),
        responsibilities: responsibilities.trim(),
        eligibilityCriteria: eligibilityCriteria.trim() || `${eligibleDegrees} | Min CGPA ${minimumCgpa}`,
        skills,
        eligibility: eligibilityPayload,
      });

      navigate('/company/internships');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to publish internship vacancy.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <Link
          to="/company/internships"
          className="text-xs text-blue-600 font-semibold hover:underline inline-flex items-center gap-1"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Back to Manage Listings</span>
        </Link>
      </div>

      <PageHeader
        title="Publish New Internship Opportunity"
        subtitle="Configure Free or Paid internship terms, automated student eligibility screening, and deadlines"
        icon={PlusCircle}
      />

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="font-medium">{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Section 1: Commercial Model */}
        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub">1. Select Internship Commercial Model</div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label
                className={`p-4 border rounded-xl cursor-pointer flex items-start gap-3 transition-all ${
                  internshipType === 'FREE'
                    ? 'bg-emerald-50/70 border-emerald-400 text-emerald-900 shadow-sm'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="internshipType"
                  value="FREE"
                  checked={internshipType === 'FREE'}
                  onChange={() => setInternshipType('FREE')}
                  className="mt-1 text-emerald-600"
                />
                <div>
                  <div className="font-bold text-xs uppercase flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <span>Free Internship (No Student Fee)</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Students do not pay any participation or registration fee. Applications are evaluated strictly on academic profile and skills.
                  </p>
                </div>
              </label>

              <label
                className={`p-4 border rounded-xl cursor-pointer flex items-start gap-3 transition-all ${
                  internshipType === 'PAID'
                    ? 'bg-indigo-50/70 border-indigo-400 text-indigo-950 shadow-sm'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="internshipType"
                  value="PAID"
                  checked={internshipType === 'PAID'}
                  onChange={() => setInternshipType('PAID')}
                  className="mt-1 text-indigo-600"
                />
                <div>
                  <div className="font-bold text-xs uppercase flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-indigo-600" />
                    <span>Paid Internship (Student Fee Required)</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Students pay a clearly disclosed participation fee via Razorpay <em>only after selection</em>.
                  </p>
                </div>
              </label>
            </div>

            {internshipType === 'PAID' && (
              <div className="p-4 bg-indigo-50/50 border border-indigo-200 rounded-xl space-y-4">
                <div className="font-bold text-xs text-indigo-900 uppercase tracking-wide">
                  Paid Internship Commercial Details
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="portal-label">
                      Internship Participation Fee (INR) <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="number"
                      min="100"
                      step="50"
                      value={internshipFee}
                      onChange={(e) => setInternshipFee(e.target.value === '' ? '' : Number(e.target.value))}
                      required
                      className="portal-input font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="portal-label">Currency Code</label>
                    <input type="text" value={currency} disabled className="portal-input font-mono" />
                  </div>

                  <div>
                    <label className="portal-label">Student Payment Deadline</label>
                    <input
                      type="date"
                      value={paymentDeadline}
                      onChange={(e) => setPaymentDeadline(e.target.value)}
                      required
                      className="portal-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="portal-label">
                    Refund & Cancellation Policy <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    rows={2}
                    value={refundPolicy}
                    onChange={(e) => setRefundPolicy(e.target.value)}
                    placeholder="Detail clear conditions for candidate cancellation or fee refund..."
                    required
                    className="portal-input"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section 2: Vacancy Parameters */}
        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub">2. Vacancy Parameters</div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="portal-label">
                Internship Title <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Java Backend Engineering Intern"
                required
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Domain / Industry Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="portal-input">
                <option value="Software Development">Software Development</option>
                <option value="Artificial Intelligence / ML">Artificial Intelligence / ML</option>
                <option value="Data Science & Analytics">Data Science & Analytics</option>
                <option value="Cybersecurity">Cybersecurity</option>
                <option value="Cloud Computing">Cloud Computing</option>
                <option value="UI/UX Design">UI/UX Design</option>
              </select>
            </div>

            <div>
              <label className="portal-label">Work Mode</label>
              <select value={workMode} onChange={(e) => setWorkMode(e.target.value)} className="portal-input">
                <option value="HYBRID">Hybrid (Workplace & Remote)</option>
                <option value="REMOTE">Remote (100% Online)</option>
                <option value="ONSITE">Onsite (Office Presence)</option>
              </select>
            </div>

            <div>
              <label className="portal-label">Office Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Duration (Months)</label>
              <input
                type="number"
                min="1"
                max="24"
                value={durationMonths}
                onChange={(e) => setDurationMonths(e.target.value === '' ? '' : Number(e.target.value))}
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Open Vacancies</label>
              <input
                type="number"
                min="1"
                value={openings}
                onChange={(e) => setOpenings(e.target.value === '' ? '' : Number(e.target.value))}
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Monthly Stipend (INR)</label>
              <input
                type="number"
                value={stipendMin}
                onChange={(e) => setStipendMin(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="0 if unpaid"
                className="portal-input font-mono"
              />
            </div>

            <div>
              <label className="portal-label">Application Deadline</label>
              <input
                type="date"
                value={applicationDeadline}
                onChange={(e) => setApplicationDeadline(e.target.value)}
                className="portal-input"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Academic Eligibility */}
        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            <span>3. Academic Eligibility & Screening Rules</span>
          </div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="portal-label">Minimum CGPA (Scale 0–10)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={minimumCgpa}
                onChange={(e) => setMinimumCgpa(e.target.value === '' ? '' : Number(e.target.value))}
                className="portal-input font-mono"
              />
            </div>

            <div>
              <label className="portal-label">Minimum Academic Percentage (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={minimumPercentage}
                onChange={(e) => setMinimumPercentage(e.target.value === '' ? '' : Number(e.target.value))}
                className="portal-input font-mono"
              />
            </div>

            <div>
              <label className="portal-label">Eligible Degrees (Comma separated)</label>
              <input
                type="text"
                value={eligibleDegrees}
                onChange={(e) => setEligibleDegrees(e.target.value)}
                placeholder="B.Tech, M.Tech, MCA, BCA"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Eligible Departments / Branches</label>
              <input
                type="text"
                value={eligibleDepartments}
                onChange={(e) => setEligibleDepartments(e.target.value)}
                placeholder="Computer Science, Information Technology, Electronics"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Eligible Semesters (e.g. 5, 6, 7, 8)</label>
              <input
                type="text"
                value={eligibleSemesters}
                onChange={(e) => setEligibleSemesters(e.target.value)}
                placeholder="5, 6, 7, 8"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Mandatory PDF Resume</label>
              <label className="flex items-center gap-2.5 pt-2 cursor-pointer text-xs text-slate-700">
                <input
                  type="checkbox"
                  id="resumeReqCheck"
                  checked={resumeRequired}
                  onChange={(e) => setResumeRequired(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Require verified PDF resume upload before applying</span>
              </label>
            </div>

            <div className="sm:col-span-2">
              <label className="portal-label">Required Technical Skills (Screened against student profile)</label>
              <input
                type="text"
                value={requiredSkills}
                onChange={(e) => setRequiredSkills(e.target.value)}
                placeholder="Java, Spring Boot, React, MySQL"
                className="portal-input"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Descriptions */}
        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub">4. Role Overview & Responsibilities</div>
          <div className="p-5 space-y-4">
            <div>
              <label className="portal-label">
                Internship Overview <span className="text-rose-600">*</span>
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide a detailed description of the team, technologies, and internship deliverables..."
                required
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Key Responsibilities</label>
              <textarea
                rows={3}
                value={responsibilities}
                onChange={(e) => setResponsibilities(e.target.value)}
                placeholder="List daily tasks, coding expectations, code reviews, and meetings..."
                className="portal-input"
              />
            </div>
          </div>
        </div>

        <div className="portal-card p-4 flex items-center justify-end gap-2.5">
          <Link to="/company/internships" className="portal-btn portal-btn-secondary">
            Cancel
          </Link>
          <button type="submit" disabled={submitting} className="portal-btn portal-btn-primary px-6">
            <Save className="w-4 h-4" />
            <span>{submitting ? 'Publishing Vacancy...' : 'Publish Internship Opportunity'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
