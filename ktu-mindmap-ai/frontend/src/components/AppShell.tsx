import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import {
  Bookmark,
  Bot,
  Cpu,
  Flame,
  LayoutDashboard,
  LogOut,
  Menu,
  Network,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, aiMode, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { to: '/dashboard', label: 'Dashboard & Heatmap', icon: LayoutDashboard },
    { to: '/pyq-analyzer', label: 'PYQ Analyzer', icon: TrendingUp },
    { to: '/important-topics', label: 'Topic Ranking', icon: Flame },
    { to: '/assistant', label: 'AI Study Assistant', icon: Bot },
    { to: '/saved-notes', label: 'Saved Notes', icon: Bookmark },
    { to: '/onboarding', label: 'Branch & Sem', icon: SlidersHorizontal },
    ...(user?.role === 'ADMIN'
      ? [{ to: '/admin', label: 'Admin CMS', icon: ShieldCheck }]
      : []),
  ];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors ${
      isActive
        ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30 font-semibold'
        : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
    }`;

  return (
    <div className="min-h-screen bg-obsidian-950 text-slate-100 mindmap-grid flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-teal-500/15 bg-obsidian-900/95 backdrop-blur-xl z-30">
        <div className="h-16 px-4 flex items-center justify-between border-b border-teal-500/15">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 text-obsidian-950 flex items-center justify-center shadow-sm">
              <Network className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-display font-bold text-sm tracking-tight text-white block">
                KTU MINDMAP AI
              </span>
              <span className="text-[10px] font-mono text-teal-400">Study Smart · Score Better</span>
            </div>
          </Link>
        </div>

        {user && (
          <div className="px-3.5 pt-4 pb-2">
            <div className="rounded-xl border border-teal-500/20 bg-obsidian-950/70 p-3 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-teal-400">
                <span>{user.profile.scheme_code}</span>
                <span>
                  {user.profile.branch_code} · {user.profile.semester_code}
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-200 truncate">{user.full_name}</p>
            </div>
          </div>
        )}

        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} className={linkClass}>
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-teal-500/15 space-y-2.5">
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-2 text-[11px] text-amber-200 flex items-center gap-2">
            <Cpu className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">
              {aiMode === 'LOCAL_RAG_DEMO' ? 'Grounded Demo Mode' : `Live LLM: ${aiMode}`}
            </span>
          </div>
          <button
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-300 hover:bg-rose-500/10 border border-rose-500/20 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <header className="sticky top-0 z-20 h-16 border-b border-teal-500/15 bg-obsidian-950/85 backdrop-blur-xl px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-700 text-slate-300 hover:bg-white/5"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/dashboard" className="text-xs font-mono text-teal-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              KTU Exam Intelligence Workspace
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            {user?.role === 'ADMIN' && (
              <Link
                to="/admin"
                className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30 text-xs font-semibold"
              >
                Admin CMS
              </Link>
            )}
            <Link
              to="/"
              className="px-3 py-1.5 rounded-xl border border-slate-700 hover:border-teal-400/40 text-xs text-slate-300 transition-colors"
            >
              Home
            </Link>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6">{children}</main>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/70 backdrop-blur-xs flex"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-72 bg-obsidian-900 border-r border-teal-500/20 h-full p-4 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-sm text-white">KTU MINDMAP AI</span>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={linkClass}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
            <button
              onClick={() => {
                setMobileOpen(false);
                logout();
                navigate('/');
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium text-rose-300 bg-rose-500/10 border border-rose-500/20"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </aside>
        </div>
      )}
    </div>
  );
};
