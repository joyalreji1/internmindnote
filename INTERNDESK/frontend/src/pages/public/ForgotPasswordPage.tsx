import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/common/Logo';
import { CheckCircle2, ChevronLeft, Mail } from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubmitted(true);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col items-center justify-center px-4 py-12 bg-slate-50">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Logo size="lg" lightText={false} className="justify-center" />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl shadow-card overflow-hidden">
          <div className="bg-navy-900 text-white px-6 py-4 border-b border-navy-800">
            <h1 className="text-base font-bold tracking-tight">Password Recovery Desk</h1>
            <p className="text-xs text-blue-200 mt-0.5">
              Reset your credentials via your registered email
            </p>
          </div>

          <div className="p-6">
            {submitted ? (
              <div className="text-center space-y-3 py-3">
                <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                </div>
                <h2 className="text-sm font-bold text-navy-900">Recovery Instructions Dispatched</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  If an account exists for <strong className="text-navy-900">{email}</strong>, a recovery link has been issued to your registered address.
                </p>
                <div className="pt-3">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Return to Sign In
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="portal-label">
                    Registered Email Address <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      placeholder="student@college.edu or hr@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="portal-input pl-9"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Provide the email associated with your Intern Desk profile.
                  </p>
                </div>

                <div className="pt-1">
                  <button type="submit" className="portal-btn portal-btn-primary w-full py-2.5">
                    Send Recovery Instructions
                  </button>
                </div>

                <div className="pt-2 text-center">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline font-semibold"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Back to Sign In</span>
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
