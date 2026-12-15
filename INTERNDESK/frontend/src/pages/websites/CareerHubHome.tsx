import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/services/api';
import { Internship } from '@/types';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Compass,
  CreditCard,
  FileCheck,
  FileText,
  GraduationCap,
  MapPin,
  Clock,
  Sparkles,
} from 'lucide-react';

export const CareerHubHome: React.FC = () => {
  const { isAuthenticated, isStudent } = useAuth();
  const [internships, setInternships] = useState<Internship[]>([]);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getInternships({ size: 4, sort: 'newest' })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res) ? res : res?.content || [];
        setInternships(list.slice(0, 4));
        setTotalCount(typeof res?.totalElements === 'number' ? res.totalElements : list.length);
      })
      .catch(() => {
        if (active) setInternships([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const features = [
    {
      title: 'Live Eligibility Matching',
      description: 'Compare your CGPA, semester, degree, and skills against every internship requirement before applying.',
      icon: CheckCircle2,
      to: '/career-hub/internships',
    },
    {
      title: 'Application Pipeline Tracker',
      description: 'Follow every stage from application review and shortlisting to interview schedules and final enrollment.',
      icon: FileCheck,
      to: '/career-hub/applications',
    },
    {
      title: 'Resume & Credential Vault',
      description: 'Manage versioned academic resumes, certifications, and transcripts in one verified student profile.',
      icon: FileText,
      to: '/career-hub/resume',
    },
    {
      title: 'Transparent Fee Payments',
      description: 'Complete enrollment fee payments cleanly for paid programs and download itemized institutional receipts.',
      icon: CreditCard,
      to: '/career-hub/payments',
    },
  ];

  return (
    <div className="bg-slate-50">
      {/* Website 1 Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-blue-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-semibold mb-5">
                <GraduationCap className="w-3.5 h-3.5" />
                Website 1 — Student Career &amp; Internship Hub
              </div>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight text-white">
                Discover verified internships matched to your academic profile.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                Explore live opportunities, verify your eligibility criteria in real time, submit your resume,
                and manage enrollment fees inside a dedicated student career experience.
              </p>

              <div className="mt-8 flex flex-wrap gap-3.5">
                <Link
                  to="/career-hub/internships"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-sm transition-colors"
                >
                  <Compass className="w-4 h-4" />
                  Browse Internships
                </Link>
                {isAuthenticated && isStudent ? (
                  <Link
                    to="/career-hub/dashboard"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white text-navy-900 hover:bg-slate-100 font-semibold text-sm transition-colors"
                  >
                    Open Student Dashboard
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    state={{ from: { pathname: '/career-hub/dashboard' } }}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm transition-colors"
                  >
                    Student Sign In
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                    Career Hub Snapshot
                  </span>
                  <Sparkles className="w-4 h-4 text-blue-300" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-navy-900/60 border border-white/10 rounded-xl p-4">
                    <div className="text-2xl font-bold text-white">
                      {totalCount !== null ? totalCount : '—'}
                    </div>
                    <div className="text-xs text-slate-300 mt-1">Open Opportunities</div>
                  </div>
                  <div className="bg-navy-900/60 border border-white/10 rounded-xl p-4">
                    <div className="text-2xl font-bold text-blue-300">9 Stages</div>
                    <div className="text-xs text-slate-300 mt-1">Tracked Lifecycle</div>
                  </div>
                </div>
                <div className="text-xs text-slate-300 bg-navy-900/40 rounded-xl p-3.5 border border-white/10">
                  Demo Student Login: <span className="font-mono text-white">arjun.sharma@student.edu</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Featured Internships from Backend */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Live Directory Feed
            </span>
            <h2 className="text-2xl font-bold text-navy-900 mt-1">Latest Open Internships</h2>
            <p className="text-sm text-slate-600 mt-1">
              Fetched directly from the INTERN DESK catalog API.
            </p>
          </div>
          <Link
            to="/career-hub/internships"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            View all internships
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
        ) : internships.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {internships.map((item) => (
              <Link
                key={item.id}
                to={`/career-hub/internships/${item.id}`}
                className="portal-card p-6 hover:border-blue-300 hover:shadow-card-hover transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
                      {item.category || 'Internship'}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                        item.internshipType === 'PAID'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {item.internshipType === 'PAID'
                        ? `Fee: ${item.currency || 'INR'} ${item.internshipFee ?? 0}`
                        : 'Free Program'}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-navy-900 group-hover:text-blue-700 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-sm font-medium text-slate-600 mt-1">{item.companyName}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {item.location || item.workMode}
                    </span>
                    {item.durationMonths && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {item.durationMonths} mo
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold text-blue-600 group-hover:translate-x-0.5 transition-transform">
                    Details <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="portal-card p-8 text-center">
            <Briefcase className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-700">No active internships currently listed.</p>
            <Link to="/career-hub/internships" className="text-sm font-semibold text-blue-600 mt-2 inline-block">
              Open Directory →
            </Link>
          </div>
        )}
      </section>

      {/* Student Capabilities */}
      <section className="bg-white border-t border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-9">
            <h2 className="text-2xl font-bold text-navy-900">Built for the Student Journey</h2>
            <p className="text-sm text-slate-600 mt-1.5">
              Every tool inside Career Hub links directly to your authenticated student workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <Link
                  key={feat.title}
                  to={feat.to}
                  className="portal-card p-5 hover:border-blue-300 hover:shadow-card-hover transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-navy-900 group-hover:text-blue-700 transition-colors">
                      {feat.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{feat.description}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                    Open module <ArrowRight className="w-3.5 h-3.5" />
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
