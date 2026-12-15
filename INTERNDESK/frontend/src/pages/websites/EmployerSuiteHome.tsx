import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/services/api';
import { Company } from '@/types';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  CreditCard,
  MapPin,
  PlusCircle,
  Users,
} from 'lucide-react';

export const EmployerSuiteHome: React.FC = () => {
  const { isAuthenticated, isCompany } = useAuth();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [totalCompanies, setTotalCompanies] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getCompanies({ size: 4 })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res) ? res : res?.content || [];
        setCompanies(list.slice(0, 4));
        setTotalCompanies(typeof res?.totalElements === 'number' ? res.totalElements : list.length);
      })
      .catch(() => {
        if (active) setCompanies([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const suiteModules = [
    {
      title: 'Internship Publisher',
      description: 'Create Free or Paid internship postings with explicit academic CGPA, degree, and skill eligibility rules.',
      icon: PlusCircle,
      to: '/employer-suite/internships/create',
    },
    {
      title: 'Applicant Pipeline CRM',
      description: 'Review student resumes, shortlist qualified applicants, schedule interviews, and issue selection decisions.',
      icon: Users,
      to: '/employer-suite/applicants',
    },
    {
      title: 'Candidate Fee Tracking',
      description: 'Monitor paid program remittances, transaction statuses, and verified institutional receipts in real time.',
      icon: CreditCard,
      to: '/employer-suite/payments',
    },
    {
      title: 'Recruitment Funnel Analytics',
      description: 'Inspect conversion rates across applications, interviews, selections, and enrolled interns.',
      icon: BarChart3,
      to: '/employer-suite/analytics',
    },
  ];

  return (
    <div className="bg-slate-50">
      {/* Website 2 Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-indigo-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold mb-5">
                <Building2 className="w-3.5 h-3.5" />
                Website 2 — Employer &amp; Talent Recruitment Suite
              </div>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight text-white">
                Hire qualified campus talent with structured hiring pipelines.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                Publish verified internship roles, enforce academic eligibility rules automatically,
                review candidate resumes, and track every stage from application to onboarding.
              </p>

              <div className="mt-8 flex flex-wrap gap-3.5">
                {isAuthenticated && isCompany ? (
                  <Link
                    to="/employer-suite/dashboard"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-sm transition-colors"
                  >
                    Open Employer Dashboard
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    state={{ from: { pathname: '/employer-suite/dashboard' } }}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-sm transition-colors"
                  >
                    Employer Sign In
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                <Link
                  to="/employer-suite/companies"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm transition-colors"
                >
                  <Building2 className="w-4 h-4" />
                  Verified Employers
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
                    Employer Network
                  </span>
                  <Briefcase className="w-4 h-4 text-indigo-300" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-navy-900/60 border border-white/10 rounded-xl p-4">
                    <div className="text-2xl font-bold text-white">
                      {totalCompanies !== null ? totalCompanies : '—'}
                    </div>
                    <div className="text-xs text-slate-300 mt-1">Partner Organizations</div>
                  </div>
                  <div className="bg-navy-900/60 border border-white/10 rounded-xl p-4">
                    <div className="text-2xl font-bold text-indigo-300">Auto-Check</div>
                    <div className="text-xs text-slate-300 mt-1">Eligibility Screening</div>
                  </div>
                </div>
                <div className="text-xs text-slate-300 bg-navy-900/40 rounded-xl p-3.5 border border-white/10">
                  Demo Company Login: <span className="font-mono text-white">hr@technova.io</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Verified Partner Directory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Employer Showcase
            </span>
            <h2 className="text-2xl font-bold text-navy-900 mt-1">Participating Organizations</h2>
            <p className="text-sm text-slate-600 mt-1">
              Verified employers actively recruiting interns through the Employer Suite.
            </p>
          </div>
          <Link
            to="/employer-suite/companies"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Explore all companies
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="portal-card p-6 animate-pulse space-y-3">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-5 bg-slate-200 rounded w-2/3" />
                <div className="h-3 bg-slate-100 rounded w-full" />
              </div>
            ))}
          </div>
        ) : companies.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {companies.map((company) => (
              <Link
                key={company.id}
                to={`/employer-suite/companies/${company.id}`}
                className="portal-card p-6 hover:border-indigo-300 hover:shadow-card-hover transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">
                      {company.industry || 'Technology'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {company.verificationStatus}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-navy-900 group-hover:text-indigo-700 transition-colors">
                    {company.companyName}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">
                    {company.description || 'Verified institutional hiring partner on INTERN DESK.'}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {[company.city, company.country].filter(Boolean).join(', ') || 'India'}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                    Company profile <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="portal-card p-8 text-center">
            <Building2 className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-700">No partner companies loaded yet.</p>
          </div>
        )}
      </section>

      {/* Suite Modules */}
      <section className="bg-white border-t border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-9">
            <h2 className="text-2xl font-bold text-navy-900">Employer Suite Workflows</h2>
            <p className="text-sm text-slate-600 mt-1.5">
              Dedicated recruitment tools for campus hiring teams and verified employers.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {suiteModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.title}
                  to={mod.to}
                  className="portal-card p-5 hover:border-indigo-300 hover:shadow-card-hover transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-navy-900 group-hover:text-indigo-700 transition-colors">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{mod.description}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                    Open tool <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
