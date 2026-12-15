import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Logo } from '@/components/common/Logo';
import { GraduationCap, Building2, AlertCircle, ArrowRight } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const { registerStudent, registerCompany } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'STUDENT' | 'COMPANY'>('STUDENT');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');

  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('Information Technology');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8 || !/(?=.*[A-Za-z])(?=.*\d)/.test(password)) {
      setError('Password must be at least 8 characters long and contain at least one letter and one number.');
      return;
    }

    setLoading(true);

    try {
      if (activeTab === 'STUDENT') {
        await registerStudent({
          fullName,
          email,
          password,
          phone: phone || undefined,
        });
        navigate('/career-hub/dashboard', { replace: true });
      } else {
        if (!companyName.trim()) {
          setError('Company name is required for employer registration.');
          setLoading(false);
          return;
        }
        await registerCompany({
          fullName,
          email,
          password,
          companyName,
          industry,
          phone: phone || undefined,
        });
        navigate('/employer-suite/dashboard', { replace: true });
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please verify your inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col items-center justify-center px-4 py-10 bg-slate-50">
      <div className="w-full max-w-xl space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <Logo size="lg" lightText={false} className="justify-center" />
          <p className="text-xs text-slate-500">
            Create an institutional student or employer account
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl shadow-card overflow-hidden">
          <div className="bg-navy-900 text-white px-6 py-4 border-b border-navy-800">
            <h1 className="text-base font-bold tracking-tight">New Account Registration</h1>
            <p className="text-xs text-blue-200 mt-0.5">
              Choose your account role below to get started
            </p>
          </div>

          <div className="p-3 bg-slate-50 border-b border-slate-200">
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveTab('STUDENT')}
                className={`py-2 px-3 text-xs font-semibold rounded-md flex items-center justify-center gap-2 transition-all ${
                  activeTab === 'STUDENT'
                    ? 'bg-white text-navy-900 shadow-sm'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                <GraduationCap className="w-4 h-4 text-blue-600" />
                <span>Student Account</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('COMPANY')}
                className={`py-2 px-3 text-xs font-semibold rounded-md flex items-center justify-center gap-2 transition-all ${
                  activeTab === 'COMPANY'
                    ? 'bg-white text-navy-900 shadow-sm'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>Company / Employer</span>
              </button>
            </div>
          </div>

          <div className="p-6 space-y-4">
            {error && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="portal-label">
                    {activeTab === 'STUDENT' ? 'Student Full Name' : 'Contact Person Full Name'}{' '}
                    <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    placeholder={activeTab === 'STUDENT' ? 'e.g. Arjun Sharma' : 'e.g. Priya Nair (HR)'}
                    className="portal-input"
                  />
                </div>

                <div>
                  <label className="portal-label">
                    Official Email Address <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder={activeTab === 'STUDENT' ? 'student@college.edu' : 'hr@company.com'}
                    className="portal-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="portal-label">
                    Password <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Min 8 characters"
                    className="portal-input"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">Include letters and digits</span>
                </div>

                <div>
                  <label className="portal-label">Contact Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="portal-input"
                  />
                </div>
              </div>

              {activeTab === 'COMPANY' && (
                <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-xl space-y-3">
                  <div className="text-xs font-bold text-navy-900 uppercase tracking-wide">
                    Organization Details
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="portal-label">
                        Company / Organization Name <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        required={activeTab === 'COMPANY'}
                        placeholder="e.g. TechNova Solutions"
                        className="portal-input"
                      />
                    </div>

                    <div>
                      <label className="portal-label">Industry Domain</label>
                      <select
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        className="portal-input"
                      >
                        <option value="Information Technology">Information Technology</option>
                        <option value="Software Development">Software Development</option>
                        <option value="Data Analytics & AI">Data Analytics & AI</option>
                        <option value="Cloud Computing & DevOps">Cloud Computing & DevOps</option>
                        <option value="Financial Technology">Financial Technology</option>
                        <option value="Electronics & Embedded Systems">Electronics & Embedded Systems</option>
                        <option value="Core Engineering">Core Engineering</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="portal-btn portal-btn-primary w-full py-2.5 text-sm"
                >
                  <span>
                    {loading
                      ? 'Submitting Registration...'
                      : activeTab === 'STUDENT'
                      ? 'Register Student Account'
                      : 'Register Company Account'}
                  </span>
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </div>
            </form>

            <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
              Already registered?{' '}
              <Link to="/login" className="text-blue-600 font-semibold hover:underline">
                Sign In to Your Account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
