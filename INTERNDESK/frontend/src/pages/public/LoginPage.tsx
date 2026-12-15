import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth, normalizeRole } from '@/context/AuthContext';
import { Logo } from '@/components/common/Logo';
import { AlertCircle, Eye, EyeOff, Lock, Mail, ArrowRight } from 'lucide-react';
import { UserRole } from '@/types';

export const LoginPage: React.FC = () => {
  const { login, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const from = (location.state as any)?.from?.pathname;

  const isPathAllowedForRole = (path: string, role: UserRole): boolean => {
    if (role === 'STUDENT') {
      return path.startsWith('/career-hub') || path.startsWith('/student') || path.startsWith('/internships');
    }
    if (role === 'COMPANY') {
      return path.startsWith('/employer-suite') || path.startsWith('/company');
    }
    if (role === 'ADMIN') {
      return path.startsWith('/governance-desk') || path.startsWith('/admin');
    }
    return false;
  };

  const getDestinationForRole = (role: UserRole): string => {
    switch (role) {
      case 'STUDENT':
        return '/career-hub/dashboard';
      case 'COMPANY':
        return '/employer-suite/dashboard';
      case 'ADMIN':
        return '/governance-desk/dashboard';
      default:
        return '/';
    }
  };

  useEffect(() => {
    if (isAuthenticated && user) {
      const currentRole = normalizeRole(user.role);
      navigate(getDestinationForRole(currentRole), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      setError('Please provide both Email Address / Username and Password.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const loggedInUser = await login(cleanEmail, cleanPassword);
      const userRole = normalizeRole(loggedInUser.role);

      if (from && isPathAllowedForRole(from, userRole)) {
        navigate(from, { replace: true });
      } else {
        navigate(getDestinationForRole(userRole), { replace: true });
      }
    } catch (err: any) {
      setError(err.message || 'Invalid email/username or password. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col items-center justify-center px-4 py-12 bg-slate-50">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <Logo size="lg" lightText={false} className="justify-center" />
          <p className="text-xs text-slate-500">
            Institutional Portal Authentication
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl shadow-card overflow-hidden">
          <div className="bg-navy-900 text-white px-6 py-4 border-b border-navy-800">
            <h1 className="text-base font-bold tracking-tight">Sign in to your account</h1>
            <p className="text-xs text-blue-200 mt-0.5">
              Enter your registered email or username to access your portal
            </p>
          </div>

          <div className="p-6 space-y-5">
            {error && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
              <input type="text" name="fake_user_name" style={{ display: 'none' }} tabIndex={-1} aria-hidden="true" />
              <input type="password" name="fake_user_pass" style={{ display: 'none' }} tabIndex={-1} aria-hidden="true" />

              <div>
                <label htmlFor="user_login_email" className="portal-label">
                  Email Address / Username <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="user_login_email"
                    name="user_login_email"
                    type="text"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="e.g. arjun.sharma@student.edu"
                    className="portal-input pl-9"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="user_login_password" className="text-xs font-semibold text-slate-700">
                    Password <span className="text-rose-600">*</span>
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="user_login_password"
                    name="user_login_password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Enter your password"
                    className="portal-input pl-9 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900 p-1 rounded"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="portal-btn portal-btn-primary w-full py-2.5 text-sm"
                >
                  <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </div>
            </form>

            <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="text-blue-600 font-semibold hover:underline">
                Register as Student or Company
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
