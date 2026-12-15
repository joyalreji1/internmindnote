import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { ArrowRight, Network, ShieldCheck, UserPlus } from 'lucide-react';

export const AuthPage: React.FC = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        const u = await login(email, password);
        toast.success(`Welcome back, ${u.full_name}`);
        if (u.role === 'ADMIN') {
          navigate('/admin');
        } else if (!u.profile.onboarding_completed) {
          navigate('/onboarding');
        } else {
          navigate('/dashboard');
        }
      } else {
        const u = await register(fullName, email, password);
        toast.success('Account created. Let us personalize your KTU dashboard.');
        navigate(u.profile.onboarding_completed ? '/dashboard' : '/onboarding');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian-950 text-slate-100 mindmap-grid flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 text-obsidian-950 flex items-center justify-center">
              <Network className="w-5 h-5" />
            </div>
            <span className="font-display font-bold text-xl text-white">KTU MINDMAP AI</span>
          </Link>
          <p className="text-xs text-slate-400">Study Smart. Understand Faster. Score Better.</p>
        </div>

        <div className="studio-card p-6 space-y-5">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-obsidian-950 border border-slate-800">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'login' ? 'bg-teal-500 text-obsidian-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'register' ? 'bg-teal-500 text-obsidian-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
                <input
                  required
                  className="studio-input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Meera Krishnan"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
              <input
                required
                type="email"
                className="studio-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
              <input
                required
                minLength={6}
                type="password"
                className="studio-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-obsidian-950 font-bold text-sm transition-all disabled:opacity-50"
            >
              {mode === 'login' ? (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Create Student Account</span>
                </>
              )}
            </button>
          </form>

          {mode === 'login' && (
            <div className="pt-4 border-t border-slate-800 space-y-2">
              <p className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                Demo Walkthrough Accounts
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('student@ktumindmap.local');
                    setPassword('Student@1234');
                  }}
                  className="p-2.5 rounded-xl border border-teal-500/25 bg-teal-500/10 text-left hover:bg-teal-500/15 transition-colors"
                >
                  <p className="text-xs font-semibold text-teal-300">Student Demo</p>
                  <p className="text-[10px] font-mono text-slate-400 truncate">student@ktumindmap.local</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin@ktumindmap.local');
                    setPassword('Admin@1234');
                  }}
                  className="p-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 text-left hover:bg-amber-500/15 transition-colors"
                >
                  <p className="text-xs font-semibold text-amber-300 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    Admin CMS
                  </p>
                  <p className="text-[10px] font-mono text-slate-400 truncate">admin@ktumindmap.local</p>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
