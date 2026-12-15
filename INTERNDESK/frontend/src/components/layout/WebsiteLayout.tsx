import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { UserRole } from '@/types';
import {
  ArrowLeft,
  ArrowRight,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

export interface WebsiteNavLink {
  to: string;
  label: string;
  end?: boolean;
}

export type WebsiteAccent = 'blue' | 'indigo' | 'emerald';

interface WebsiteLayoutProps {
  websiteName: string;
  websiteCode: string;
  tagline: string;
  basePath: string;
  accent: WebsiteAccent;
  icon: React.ElementType;
  navLinks: WebsiteNavLink[];
  dashboardPath: string;
  allowedRole: UserRole;
  showRegisterButton?: boolean;
  children: React.ReactNode;
}

const ACCENT_MAP: Record<
  WebsiteAccent,
  {
    iconBg: string;
    badge: string;
    activeNav: string;
    primaryBtn: string;
    topBarBorder: string;
  }
> = {
  blue: {
    iconBg: 'bg-blue-600 text-white shadow-sm',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    activeNav: 'bg-blue-50 text-blue-700 font-semibold',
    primaryBtn: 'bg-blue-600 hover:bg-blue-700 text-white',
    topBarBorder: 'border-t-4 border-t-blue-600',
  },
  indigo: {
    iconBg: 'bg-indigo-600 text-white shadow-sm',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    activeNav: 'bg-indigo-50 text-indigo-700 font-semibold',
    primaryBtn: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    topBarBorder: 'border-t-4 border-t-indigo-600',
  },
  emerald: {
    iconBg: 'bg-emerald-600 text-white shadow-sm',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    activeNav: 'bg-emerald-50 text-emerald-700 font-semibold',
    primaryBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    topBarBorder: 'border-t-4 border-t-emerald-600',
  },
};

export const WebsiteLayout: React.FC<WebsiteLayoutProps> = ({
  websiteName,
  websiteCode,
  tagline,
  basePath,
  accent,
  icon: Icon,
  navLinks,
  dashboardPath,
  allowedRole,
  showRegisterButton = true,
  children,
}) => {
  const { user, isAuthenticated, logout, isStudent, isCompany, isAdmin } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const theme = ACCENT_MAP[accent];

  const getFallbackDashboard = () => {
    if (isStudent) return '/career-hub/dashboard';
    if (isCompany) return '/employer-suite/dashboard';
    if (isAdmin) return '/governance-desk/dashboard';
    return '/';
  };

  const hasMatchingRole =
    (allowedRole === 'STUDENT' && isStudent) ||
    (allowedRole === 'COMPANY' && isCompany) ||
    (allowedRole === 'ADMIN' && isAdmin);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
      isActive ? theme.activeNav : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100'
    }`;

  const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors ${
      isActive ? theme.activeNav : 'text-slate-700 hover:bg-slate-50'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Unified Platform Top Utility Bar */}
      <div className={`bg-navy-900 text-slate-200 border-b border-navy-800 ${theme.topBarBorder}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between text-xs">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 font-medium text-white hover:text-blue-300 transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Main Platform</span>
            </Link>
            <span className="text-slate-500 hidden sm:inline">|</span>
            <span className="text-slate-400 truncate hidden sm:inline">{tagline}</span>
          </div>

          <div className="hidden md:flex items-center gap-4 text-[11px] font-medium">
            <Link
              to="/career-hub"
              className={
                basePath === '/career-hub' ? 'text-white font-semibold' : 'text-slate-400 hover:text-white'
              }
            >
              Career Hub
            </Link>
            <Link
              to="/employer-suite"
              className={
                basePath === '/employer-suite' ? 'text-white font-semibold' : 'text-slate-400 hover:text-white'
              }
            >
              Employer Suite
            </Link>
            <Link
              to="/governance-desk"
              className={
                basePath === '/governance-desk' ? 'text-white font-semibold' : 'text-slate-400 hover:text-white'
              }
            >
              Governance Desk
            </Link>
          </div>
        </div>
      </div>

      {/* Dedicated Website Header & Navigation */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 gap-4">
            <Link to={basePath} className="flex items-center gap-3 shrink-0 group">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${theme.iconBg}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-navy-900 tracking-tight group-hover:text-blue-700 transition-colors">
                    {websiteName}
                  </span>
                  <span
                    className={`hidden sm:inline-flex px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded border ${theme.badge}`}
                  >
                    {websiteCode}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 hidden lg:block">INTERN DESK Suite</div>
              </div>
            </Link>

            {/* Desktop Website Nav */}
            <nav className="hidden lg:flex items-center gap-1 overflow-x-auto">
              {navLinks.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                  {item.label}
                </NavLink>
              ))}
            </nav>

            {/* Desktop Actions */}
            <div className="hidden md:flex items-center gap-2.5 shrink-0">
              {isAuthenticated && user ? (
                <>
                  <Link
                    to={hasMatchingRole ? dashboardPath : getFallbackDashboard()}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg transition-colors shadow-xs ${theme.primaryBtn}`}
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span>{hasMatchingRole ? 'Workspace' : 'My Portal'}</span>
                  </Link>
                  <button
                    onClick={() => {
                      logout();
                      navigate('/');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Sign Out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    state={{ from: { pathname: dashboardPath } }}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg transition-colors shadow-xs ${theme.primaryBtn}`}
                  >
                    <span>Sign In</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  {showRegisterButton && (
                    <Link
                      to="/register"
                      className="px-3.5 py-2 text-sm font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      Register
                    </Link>
                  )}
                </>
              )}
            </div>

            {/* Mobile Toggle */}
            <div className="lg:hidden flex items-center">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 focus:outline-none"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 pt-2 pb-5 space-y-2 shadow-lg">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-semibold text-navy-900 bg-slate-100 rounded-lg"
            >
              <LayoutGrid className="w-4 h-4" />
              Back to Main Platform
            </Link>
            <div className="space-y-1 pt-1">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={mobileNavLinkClass}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              {isAuthenticated && user ? (
                <>
                  <Link
                    to={hasMatchingRole ? dashboardPath : getFallbackDashboard()}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg ${theme.primaryBtn}`}
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Open Workspace
                  </Link>
                  <button
                    onClick={() => {
                      logout();
                      setMobileMenuOpen(false);
                      navigate('/');
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-red-600 bg-red-50 rounded-lg"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    state={{ from: { pathname: dashboardPath } }}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`w-full text-center px-4 py-2.5 text-sm font-semibold rounded-lg ${theme.primaryBtn}`}
                  >
                    Sign In to {websiteName}
                  </Link>
                  {showRegisterButton && (
                    <Link
                      to="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full text-center px-4 py-2.5 text-sm font-semibold text-navy-900 bg-slate-100 rounded-lg"
                    >
                      Register Account
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Dedicated Website Footer */}
      <footer className="bg-navy-900 text-slate-300 border-t border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center gap-2.5 text-white font-bold text-base mb-2">
                <Icon className="w-5 h-5 text-blue-400" />
                <span>{websiteName}</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                {tagline}. Part of the unified INTERN DESK multi-service platform.
              </p>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
                {websiteName} Links
              </h4>
              <ul className="space-y-2 text-sm">
                {navLinks.slice(0, 4).map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="text-slate-400 hover:text-white transition-colors">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
                Unified Platform
              </h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link to="/" className="text-blue-400 hover:text-blue-300 font-medium transition-colors">
                    Main Platform Homepage
                  </Link>
                </li>
                <li>
                  <Link to="/career-hub" className="text-slate-400 hover:text-white transition-colors">
                    Website 1: Student Career Hub
                  </Link>
                </li>
                <li>
                  <Link to="/employer-suite" className="text-slate-400 hover:text-white transition-colors">
                    Website 2: Employer Recruitment Suite
                  </Link>
                </li>
                <li>
                  <Link to="/governance-desk" className="text-slate-400 hover:text-white transition-colors">
                    Website 3: Governance &amp; Payment Desk
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-400">
            <p>© {new Date().getFullYear()} INTERN DESK — {websiteName}</p>
            <Link to="/" className="text-slate-300 hover:text-white transition-colors">
              Return to Common Platform →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
