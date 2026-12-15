import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  CreditCard,
  FileCheck,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { isAuthenticated, isStudent, isCompany, isAdmin, user } = useAuth();

  const getActiveDashboard = () => {
    if (isStudent) return '/career-hub/dashboard';
    if (isCompany) return '/employer-suite/dashboard';
    if (isAdmin) return '/governance-desk/dashboard';
    return '/login';
  };

  const services = [
    {
      code: 'Website 01',
      title: 'Student Career & Internship Hub',
      subtitle: 'Academic Discovery & Applications',
      description:
        'A dedicated student portal to discover live internships, validate CGPA & skill eligibility automatically, manage resumes, track applications, and settle program fees.',
      to: '/career-hub',
      dashboardTo: '/career-hub/dashboard',
      exploreLabel: 'Explore Career Hub',
      secondaryLabel: 'Browse Live Internships',
      secondaryTo: '/career-hub/internships',
      icon: GraduationCap,
      accentBorder: 'hover:border-blue-400 border-t-4 border-t-blue-600',
      iconBg: 'bg-blue-50 text-blue-600 border border-blue-100',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
      btnClass: 'bg-blue-600 hover:bg-blue-700 text-white',
      linkClass: 'text-blue-600 hover:text-blue-700',
      highlights: [
        'Real-time CGPA & degree eligibility evaluation',
        '9-stage internship application lifecycle tracker',
        'Resume vault & itemized payment receipts',
      ],
    },
    {
      code: 'Website 02',
      title: 'Employer & Talent Recruitment Suite',
      subtitle: 'Corporate Hiring & Pipeline CRM',
      description:
        'A purpose-built hiring workspace for verified organizations to publish Free or Paid internships, screen eligible applicants, schedule interviews, and monitor funnel metrics.',
      to: '/employer-suite',
      dashboardTo: '/employer-suite/dashboard',
      exploreLabel: 'Explore Employer Suite',
      secondaryLabel: 'View Verified Companies',
      secondaryTo: '/employer-suite/companies',
      icon: Building2,
      accentBorder: 'hover:border-indigo-400 border-t-4 border-t-indigo-600',
      iconBg: 'bg-indigo-50 text-indigo-600 border border-indigo-100',
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      btnClass: 'bg-indigo-600 hover:bg-indigo-700 text-white',
      linkClass: 'text-indigo-600 hover:text-indigo-700',
      highlights: [
        'Verified employer showcase & profile manager',
        'Configurable academic & skill eligibility rules',
        'Applicant pipeline, interview notes & analytics',
      ],
    },
    {
      code: 'Website 03',
      title: 'Placement Governance & Payment Desk',
      subtitle: 'Institutional Oversight & Compliance',
      description:
        'An institutional command desk for placement officers and administrators to verify partner employers, review payment & refund ledgers, export CSV reports, and audit activity.',
      to: '/governance-desk',
      dashboardTo: '/governance-desk/dashboard',
      exploreLabel: 'Explore Governance Desk',
      secondaryLabel: 'Inspect Audit & Reports',
      secondaryTo: '/governance-desk/reports',
      icon: ShieldCheck,
      accentBorder: 'hover:border-emerald-400 border-t-4 border-t-emerald-600',
      iconBg: 'bg-emerald-50 text-emerald-600 border border-emerald-100',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
      linkClass: 'text-emerald-600 hover:text-emerald-700',
      highlights: [
        'Employer verification & moderation queue',
        'Platform payment verification & refund desk',
        'One-click CSV reports & immutable audit logs',
      ],
    },
  ];

  const pillars = [
    {
      icon: Layers,
      title: 'Unified Multi-Service Architecture',
      detail: 'Three standalone website experiences sharing one Spring Boot 3.2.5 + JWT backend.',
    },
    {
      icon: Lock,
      title: 'Role-Based Access Control',
      detail: 'Dedicated experiences for Student, Company, and Admin roles without cross-role leakage.',
    },
    {
      icon: FileCheck,
      title: 'Automated Academic Verification',
      detail: 'Instant eligibility checks match student profiles against internship posting thresholds.',
    },
    {
      icon: CreditCard,
      title: 'Auditable Payment Workflows',
      detail: 'Verified payment capture, refund reviews, and CSV reconciliation across every cohort.',
    },
  ];

  return (
    <div className="bg-slate-50">
      {/* Common Platform Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-navy-900 via-navy-900 to-navy-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/25 text-blue-200 text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              INTERN DESK — Unified Multi-Service Platform
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.12]">
              Three Purpose-Built Platforms.{' '}
              <span className="text-blue-400">One Unified Internship Ecosystem.</span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
              Access student career discovery, corporate recruitment pipelines, and institutional placement governance
              from one cohesive Java Spring Boot + React architecture.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <a
                href="#services"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-sm transition-colors"
              >
                <Compass className="w-4 h-4" />
                Explore All Three Websites
              </a>

              {isAuthenticated && user ? (
                <Link
                  to={getActiveDashboard()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white text-navy-900 hover:bg-slate-100 font-semibold text-sm transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Continue to Workspace
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm transition-colors"
                >
                  Sign In / Register
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Three Service / Website Cards */}
      <section id="services" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-10 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {services.map((service) => {
            const Icon = service.icon;
            return (
              <div
                key={service.to}
                className={`bg-white rounded-2xl border border-slate-200 shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all duration-200 p-7 flex flex-col justify-between ${service.accentBorder}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${service.iconBg}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span
                      className={`px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider rounded-full border ${service.badgeClass}`}
                    >
                      {service.code}
                    </span>
                  </div>

                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {service.subtitle}
                  </p>
                  <h2 className="text-xl font-bold text-navy-900 mt-1 leading-snug">
                    {service.title}
                  </h2>
                  <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                    {service.description}
                  </p>

                  <ul className="mt-5 space-y-2.5">
                    {service.highlights.map((point) => (
                      <li key={point} className="flex items-start gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 pt-5 border-t border-slate-100 space-y-3">
                  <Link
                    to={service.to}
                    className={`w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors shadow-xs ${service.btnClass}`}
                  >
                    <span>{service.exploreLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <Link to={service.secondaryTo} className={`font-semibold ${service.linkClass}`}>
                      {service.secondaryLabel} →
                    </Link>
                    <Link
                      to={service.dashboardTo}
                      className="text-slate-500 hover:text-navy-900 font-medium transition-colors"
                    >
                      Portal
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* About the Unified Platform */}
      <section id="about" className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                About INTERN DESK
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-navy-900 mt-2 leading-tight">
                Designed to serve campuses, recruiters, and governance boards without fragmentation.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-4 leading-relaxed">
                Instead of maintaining three disconnected systems with separate logins and mismatched data,
                INTERN DESK organizes every stakeholder workflow into three focused web applications backed
                by a single transactional Spring Boot core and persistent database.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-sm font-semibold transition-colors"
                >
                  <Users className="w-4 h-4" />
                  Create Account
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-navy-900 text-sm font-semibold transition-colors"
                >
                  Access Existing Account
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {pillars.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div key={pillar.title} className="portal-card p-5 bg-slate-50/70">
                    <div className="w-9 h-9 rounded-lg bg-navy-900 text-white flex items-center justify-center mb-3.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-bold text-navy-900">{pillar.title}</h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{pillar.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Quick Demo Walkthrough Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-navy-900 text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div>
            <h3 className="text-lg font-bold text-white">Ready to explore all three portals live?</h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Use the seeded hackathon demo credentials (<span className="font-mono text-white">Password@123</span>) across each website experience:
              {' '}<span className="font-mono text-blue-300">arjun.sharma@student.edu</span> ·{' '}
              <span className="font-mono text-indigo-300">hr@technova.io</span> ·{' '}
              <span className="font-mono text-emerald-300">admin@interndesk.com</span>
            </p>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shrink-0 transition-colors"
          >
            Sign In Now
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
};
