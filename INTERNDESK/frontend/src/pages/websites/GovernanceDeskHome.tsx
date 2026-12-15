import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowRight,
  Building2,
  CreditCard,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  ShieldCheck,
  Users,
} from 'lucide-react';

export const GovernanceDeskHome: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();

  const governanceModules = [
    {
      title: 'Employer Verification Queue',
      description: 'Approve, reject, or suspend registered organizations before their internships become visible to students.',
      icon: Building2,
      to: '/governance-desk/companies',
    },
    {
      title: 'Payments & Refund Ledger',
      description: 'Audit enrollment fee collections, verify settlement statuses, and review student refund requests.',
      icon: CreditCard,
      to: '/governance-desk/payments',
    },
    {
      title: 'Placement Reports & CSV Exports',
      description: 'Generate institutional summary metrics and export enrollment, payment, and verification datasets.',
      icon: FileSpreadsheet,
      to: '/governance-desk/reports',
    },
    {
      title: 'Immutable Audit Logs',
      description: 'Inspect security-critical user actions, approvals, and administrative updates with actor and timestamp history.',
      icon: History,
      to: '/governance-desk/audit-logs',
    },
  ];

  const oversightPillars = [
    {
      label: 'Role-Enforced Control',
      detail: 'Protected behind Spring Security JWT verification exclusively for institutional ADMIN accounts.',
    },
    {
      label: 'End-to-End Student & Application Visibility',
      detail: 'Monitor active cohorts, application outcomes, and compliance across every academic department.',
    },
    {
      label: 'Single-Click CSV Auditing',
      detail: 'Export verified placement and payment ledgers ready for university review boards.',
    },
  ];

  return (
    <div className="bg-slate-50">
      {/* Website 3 Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-emerald-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-semibold mb-5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Website 3 — Placement Governance &amp; Payment Desk
              </div>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight text-white">
                Institutional oversight, employer verification, and fee compliance.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                Centralized command desk for placement officers and administrators to verify partner employers,
                audit program payments, export CSV reports, and trace platform-wide activity logs.
              </p>

              <div className="mt-8 flex flex-wrap gap-3.5">
                {isAuthenticated && isAdmin ? (
                  <Link
                    to="/governance-desk/dashboard"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-sm transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Open Governance Dashboard
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    state={{ from: { pathname: '/governance-desk/dashboard' } }}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-sm transition-colors"
                  >
                    Admin Sign In
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                <Link
                  to="/governance-desk/payments"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm transition-colors"
                >
                  <CreditCard className="w-4 h-4" />
                  Payment Ledger
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                    Compliance Controls
                  </span>
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                </div>
                <div className="space-y-3">
                  {oversightPillars.map((pillar) => (
                    <div
                      key={pillar.label}
                      className="bg-navy-900/60 border border-white/10 rounded-xl p-3.5"
                    >
                      <div className="text-xs font-bold text-white">{pillar.label}</div>
                      <div className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                        {pillar.detail}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-xs text-slate-300 bg-navy-900/40 rounded-xl p-3.5 border border-white/10">
                  Demo Admin Login: <span className="font-mono text-white">admin@interndesk.com</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Governance Modules Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Administrative Operations
            </span>
            <h2 className="text-2xl font-bold text-navy-900 mt-1">Governance &amp; Audit Workspaces</h2>
            <p className="text-sm text-slate-600 mt-1">
              Sign in with an Admin account to access live institutional records and actions.
            </p>
          </div>
          <Link
            to="/governance-desk/students"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 hover:text-emerald-700"
          >
            <Users className="w-4 h-4" />
            Manage Student Directory
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {governanceModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.title}
                to={mod.to}
                className="portal-card p-6 hover:border-emerald-300 hover:shadow-card-hover transition-all group flex items-start gap-4"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-bold text-navy-900 group-hover:text-emerald-700 transition-colors">
                    {mod.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{mod.description}</p>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                    Open governance tool <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
