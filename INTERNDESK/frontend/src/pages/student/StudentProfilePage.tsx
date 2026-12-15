import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { PageHeader, LoadingState } from '@/components/common/UiPrimitives';
import {
  User,
  GraduationCap,
  Save,
  CheckCircle2,
  AlertCircle,
  FileText,
} from 'lucide-react';

export const StudentProfilePage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [universityName, setUniversityName] = useState('');
  const [degree, setDegree] = useState('');
  const [department, setDepartment] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [currentSemester, setCurrentSemester] = useState<number | ''>('');
  const [graduationYear, setGraduationYear] = useState<number | ''>('');
  const [cgpa, setCgpa] = useState<number | ''>('');
  const [professionalSummary, setProfessionalSummary] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('India');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  const loadProfile = async () => {
    try {
      const data = await api.getStudentProfile();
      setFullName(data.fullName || '');
      setEmail(data.email || '');
      setPhone(data.phone || '');
      setRegistrationNumber(data.registrationNumber || '');
      setCollegeName(data.collegeName || '');
      setUniversityName(data.universityName || '');
      setDegree(data.degree || '');
      setDepartment(data.department || '');
      setSpecialization(data.specialization || '');
      setCurrentSemester(data.currentSemester || '');
      setGraduationYear(data.graduationYear || '');
      setCgpa(data.cgpa || '');
      setProfessionalSummary(data.professionalSummary || '');
      setCity(data.city || '');
      setState(data.state || '');
      setCountry(data.country || 'India');
      setLinkedinUrl(data.linkedinUrl || '');
      setGithubUrl(data.githubUrl || '');
      setPortfolioUrl(data.portfolioUrl || '');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load student profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      await api.updateStudentProfile({
        fullName,
        phone,
        registrationNumber,
        collegeName,
        universityName,
        degree,
        department,
        specialization,
        currentSemester: currentSemester !== '' ? Number(currentSemester) : undefined,
        graduationYear: graduationYear !== '' ? Number(graduationYear) : undefined,
        cgpa: cgpa !== '' ? Number(cgpa) : undefined,
        professionalSummary,
        city,
        state,
        country,
        linkedinUrl,
        githubUrl,
        portfolioUrl,
      });
      setSuccessMsg('Profile records updated successfully in database.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update profile records.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingState message="Loading student academic profile..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Profile Management"
        subtitle="Maintain your verified academic records, contact info, and career portfolio"
        icon={User}
      />

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="font-medium">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="font-medium">{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-blue-600" />
            <span>1. Academic Enrollment & College Records</span>
          </div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="portal-label">University Reg. / Roll Number</label>
              <input
                type="text"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="e.g. TRV22CS045"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">College / Institute Name</label>
              <input
                type="text"
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                placeholder="College of Engineering"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Affiliated University</label>
              <input
                type="text"
                value={universityName}
                onChange={(e) => setUniversityName(e.target.value)}
                placeholder="State Technological University"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Degree Program</label>
              <input
                type="text"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                placeholder="B.Tech / B.E."
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Branch / Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Computer Science & Engineering"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Current Semester</label>
              <select
                value={currentSemester}
                onChange={(e) => setCurrentSemester(e.target.value ? Number(e.target.value) : '')}
                className="portal-input"
              >
                <option value="">Select Semester</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="portal-label">Graduation Year</label>
              <input
                type="number"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value ? Number(e.target.value) : '')}
                placeholder="2026"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Cumulative GPA (CGPA)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="10"
                value={cgpa}
                onChange={(e) => setCgpa(e.target.value ? Number(e.target.value) : '')}
                placeholder="e.g. 8.65"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Specialization / Minor</label>
              <input
                type="text"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                placeholder="e.g. Artificial Intelligence"
                className="portal-input"
              />
            </div>
          </div>
        </div>

        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub flex items-center gap-2">
            <User className="w-4 h-4 text-blue-600" />
            <span>2. Personal & Contact Details</span>
          </div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="portal-label">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Registered Email (Read Only)</label>
              <input type="email" value={email} disabled className="portal-input" />
            </div>

            <div>
              <label className="portal-label">Mobile Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Thiruvananthapuram"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">State</label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="Kerala"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="portal-input"
              />
            </div>
          </div>
        </div>

        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" />
            <span>3. Academic Summary & Online Portfolio Links</span>
          </div>

          <div className="p-5 space-y-4">
            <div>
              <label className="portal-label">Career Statement / Summary</label>
              <textarea
                rows={3}
                value={professionalSummary}
                onChange={(e) => setProfessionalSummary(e.target.value)}
                placeholder="Brief summary of your technical interests, skills, and internship objectives..."
                className="portal-input"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="portal-label">LinkedIn Profile URL</label>
                <input
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className="portal-input"
                />
              </div>

              <div>
                <label className="portal-label">GitHub Profile URL</label>
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username"
                  className="portal-input"
                />
              </div>

              <div>
                <label className="portal-label">Portfolio / Project URL</label>
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://portfolio.dev"
                  className="portal-input"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="portal-card p-4 flex items-center justify-end">
          <button type="submit" disabled={saving} className="portal-btn portal-btn-primary px-6 py-2.5">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Records...' : 'Save Profile Details'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
