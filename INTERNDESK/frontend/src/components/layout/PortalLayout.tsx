import React, { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/services/api';
import { Logo } from '@/components/common/Logo';
import {
  LayoutDashboard,
  User,
  Briefcase,
  FileText,
  FileCheck,
  Bell,
  Settings,
  Building2,
  Users,
  FileSpreadsheet,
  History,
  LogOut,
  ChevronRight,
  Menu,
  X,
  PlusCircle,
  BarChart3,
  CreditCard,
  ExternalLink,
} from 'lucide-react';

interface PortalLayoutProps {
  children: React.ReactNode;
}

export const PortalLayout: React.FC<PortalLayoutProps> = ({ children }) => {
  const { user, logout, isStudent, isCompany, isAdmin } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let isMounted = true;
    const fetchUnread = async () => {
      try {
        const res = await api.getUnreadNotificationCount();
        if (isMounted) setUnreadCount(res.unreadCount || 0);
      } catch {
        // Silently ignore
      }
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const inCareerHub = location.pathname.startsWith('/career-hub');
  const inEmployerSuite = location.pathname.startsWith('/employer-suite');
  const inGovernanceDesk = location.pathname.startsWith('/governance-desk');

  const studentPrefix = inCareerHub ? '/career-hub' : '/student';
  const companyPrefix = inEmployerSuite ? '/employer-suite' : '/company';
  const adminPrefix = inGovernanceDesk ? '/governance-desk' : '/admin';

  const studentLinks = [
    { to: `${studentPrefix}/dashboard`, label: 'Dashboard', icon: LayoutDashboard },
    { to: `${studentPrefix}/internships`, label: 'Browse Internships', icon: Briefcase },
    { to: `${studentPrefix}/applications`, label: 'My Applications', icon: FileCheck },
    { to: `${studentPrefix}/payments`, label: 'Fee Payments', icon: CreditCard },
    { to: `${studentPrefix}/profile`, label: 'Academic Profile', icon: User },
    { to: `${studentPrefix}/resume`, label: 'Resume Manager', icon: FileText },
    { to: `${studentPrefix}/notifications`, label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: `${studentPrefix}/settings`, label: 'Settings', icon: Settings },
  ];

  const companyLinks = [
    { to: `${companyPrefix}/dashboard`, label: 'Overview', icon: LayoutDashboard },
    { to: `${companyPrefix}/internships`, label: 'Internship Postings', icon: Briefcase },
    { to: `${companyPrefix}/internships/create`, label: 'Post New Internship', icon: PlusCircle },
    { to: `${companyPrefix}/applicants`, label: 'Applicants Pipeline', icon: Users },
    { to: `${companyPrefix}/payments`, label: 'Candidate Payments', icon: CreditCard },
    { to: `${companyPrefix}/profile`, label: 'Company Profile', icon: Building2 },
    { to: `${companyPrefix}/analytics`, label: 'Analytics', icon: BarChart3 },
    { to: `${companyPrefix}/settings`, label: 'Settings', icon: Settings },
  ];

  const adminLinks = [
    { to: `${adminPrefix}/dashboard`, label: 'Dashboard', icon: LayoutDashboard },
    { to: `${adminPrefix}/students`, label: 'Students', icon: User },
    { to: `${adminPrefix}/companies`, label: 'Companies', icon: Building2 },
    { to: `${adminPrefix}/internships`, label: 'Internships', icon: Briefcase },
    { to: `${adminPrefix}/applications`, label: 'Applications', icon: FileCheck },
    { to: `${adminPrefix}/payments`, label: 'Platform Payments', icon: CreditCard },
    { to: `${adminPrefix}/reports`, label: 'Reports & CSV', icon: FileSpreadsheet },
    { to: `${adminPrefix}/audit-logs`, label: 'Audit Logs', icon: History },
    { to: `${adminPrefix}/settings`, label: 'Settings', icon: Settings },
  ];

  let currentLinks = studentLinks;
  let portalTitle = 'Career Hub Workspace';
  let websiteHomePath = '/career-hub';
  let websiteHomeLabel = 'Career Hub Home';

  if (isCompany) {
    currentLinks = companyLinks;
    portalTitle = 'Employer Suite Workspace';
    websiteHomePath = '/employer-suite';
    websiteHomeLabel = 'Employer Suite Home';
  } else if (isAdmin) {
    currentLinks = adminLinks;
    portalTitle = 'Governance Desk Workspace';
    websiteHomePath = '/governance-desk';
    websiteHomeLabel = 'Governance Desk Home';
  }

  const activeBreadcrumb =
    currentLinks.find(
      (l) =>
        location.pathname === l.to ||
        (!l.to.endsWith('/dashboard') && location.pathname.startsWith(l.to))
    )?.label || 'Overview';

  const initials =
    user?.fullName
      ?.split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'ID';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <div className="space-y-1">
      {currentLinks.map((link) => {
        const Icon = link.icon;
        return (
          <NavLink
            key={link.to}
            to={link.to}
            end={
              link.to.endsWith('/dashboard') ||
              link.to === '/company/internships' ||
              link.to === '/employer-suite/internships'
            }
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm font-semibold'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{link.label}</span>
            </span>
            {link.badge !== undefined && link.badge > 0 && (
              <span className="ml-2 px-2 py-0.5 bg-rose-500 text-white text-[10px] font-bold rounded-full tabular-nums">
                {link.badge}
              </span>
            )}
          </NavLink>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-navy-900 text-white border-r border-navy-800 z-30">
        <div className="h-16 px-5 flex items-center border-b border-white/10 shrink-0">
          <Logo size="sm" lightText={true} />
        </div>

        <div className="px-4 pt-5 pb-2">
          <div className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
              {portalTitle}
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-400" title="System Active" />
          </div>
        </div>

        <nav className="flex-1 px-3 py-3 overflow-y-auto">{renderNavLinks()}</nav>

        <div className="p-4 border-t border-white/10 space-y-1.5 shrink-0">
          <Link
            to={websiteHomePath}
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-blue-200 hover:bg-white/10 hover:text-white transition-colors"
          >
            <span>{websiteHomeLabel}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/"
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            <span>Main Platform Home</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <div className="px-3 pt-1 text-[11px] text-slate-400">
            Session 2026–2027
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-navy-900 text-white flex flex-col h-full shadow-2xl z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
              <Logo size="sm" lightText={true} />
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-4 pt-4 pb-1">
              <div className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] font-semibold uppercase tracking-wider text-blue-200">
                {portalTitle}
              </div>
            </div>
            <nav className="flex-1 px-3 py-3 overflow-y-auto">
              {renderNavLinks(() => setMobileMenuOpen(false))}
            </nav>
            <div className="p-4 border-t border-white/10 space-y-2">
              <Link
                to={websiteHomePath}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-blue-200 hover:bg-white/10 hover:text-white transition-colors"
              >
                <span>{websiteHomeLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <span>Main Platform Home</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-rose-600 text-white text-xs font-semibold transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-navy-900 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
              <Link to="/" className="text-slate-500 hover:text-blue-600 transition-colors hidden sm:inline">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden sm:inline shrink-0" />
              <span className="text-slate-600 font-medium hidden md:inline truncate">{portalTitle}</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden md:inline shrink-0" />
              <span className="font-semibold text-navy-900 truncate">{activeBreadcrumb}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {isStudent && (
              <Link
                to={`${studentPrefix}/notifications`}
                className="relative p-2 rounded-lg text-slate-600 hover:text-navy-900 hover:bg-slate-100 transition-colors"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
                )}
              </Link>
            )}

            <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="w-7 h-7 rounded-full bg-navy-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="leading-tight">
                <div className="text-xs font-semibold text-slate-900 max-w-[150px] truncate">
                  {user?.fullName}
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-blue-700">
                  {user?.role}
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="portal-btn portal-btn-secondary text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
              title="Logout from system"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>

        {/* Subtle Institutional Footer */}
        <footer className="bg-white border-t border-slate-200 py-3.5 px-4 sm:px-6 lg:px-8 mt-auto">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span>INTERN DESK — Centralized Internship Management Platform</span>
            <span>Academic Session 2026–2027</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
