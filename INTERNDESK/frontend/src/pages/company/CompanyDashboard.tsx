import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { CompanyDashboardData } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { PageHeader, StatCard, LoadingState, EmptyState } from '@/components/common/UiPrimitives';
import {
  Briefcase,
  Users,
  PlusCircle,
  Building2,
  ChevronRight,
  CreditCard,
  Clock,
  CheckCircle2,
  BarChart3,
  LayoutDashboard,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export const CompanyDashboard: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<CompanyDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.getCompanyDashboard();
        setData(res);
      } catch (err) {
        console.error('Failed to load company dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return <LoadingState message="Loading company recruiter dashboard..." />;
  }

  const recentApplicants = data?.recentApplicants || [];
  const activePostings = data?.myInternships || [];

  const funnelData = data?.applicantsByStatus
    ? Object.entries(data.applicantsByStatus).map(([stage, count]) => ({
        stage: stage.replace(/_/g, ' '),
        candidates: count,
      }))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Company Recruitment Dashboard"
        subtitle="Overview of internship postings, active candidates, and recruitment funnel"
        icon={LayoutDashboard}
        actions={
          <Link to="/company/internships/create" className="portal-btn portal-btn-primary">
            <PlusCircle className="w-4 h-4" />
            <span>Post New Internship</span>
          </Link>
        }
      />

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Postings"
          value={data?.totalInternships ?? data?.myInternships?.length ?? 0}
          sublabel={
            (data?.freeInternships ?? data?.freeInternshipCount) !== undefined
              ? `${data?.freeInternships ?? data?.freeInternshipCount ?? 0} Free · ${data?.paidInternships ?? data?.paidInternshipCount ?? 0} Paid`
              : 'Published roles'
          }
          icon={Briefcase}
          tone="blue"
        />
        <StatCard
          label="Enrolled Candidates"
          value={data?.enrolledCount || 0}
          sublabel="Seats confirmed & verified"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Payment Pending"
          value={data?.paymentPendingCount || 0}
          sublabel="Selected awaiting fee"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Collected Fees"
          value={`₹${data?.totalCollectedFees?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}`}
          sublabel="Razorpay net remittance"
          icon={CreditCard}
          tone="indigo"
        />
      </div>

      {/* Organization Summary + Pipeline Funnel Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="portal-card overflow-hidden flex flex-col justify-between">
          <div className="portal-header-sub flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              <span>Organization Summary</span>
            </div>
            <Link to="/company/profile" className="text-xs font-semibold text-blue-600 hover:underline">
              Edit Profile
            </Link>
          </div>

          <div className="p-5 space-y-3.5 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Organization
              </span>
              <span className="block font-bold text-navy-900 text-sm mt-0.5">
                {user?.fullName || 'Company Employer'}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-slate-600">Verification Status</span>
              <StatusBadge status="VERIFIED" size="sm" />
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-slate-600">Total Applicants</span>
              <span className="font-bold text-navy-900 tabular-nums">{data?.totalApplicants || 0}</span>
            </div>

            <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-100 flex items-center justify-between">
              <span className="font-semibold text-navy-900">Pending Review</span>
              <span className="font-bold text-blue-700 tabular-nums">{data?.pendingReviewCount || 0}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 portal-card overflow-hidden flex flex-col">
          <div className="portal-header-sub flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              <span>Recruitment Pipeline Distribution</span>
            </div>
            <Link to="/company/analytics" className="text-xs font-semibold text-blue-600 hover:underline">
              Detailed Analytics
            </Link>
          </div>

          <div className="p-5 flex-1 min-h-[240px]">
            {funnelData.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No applicant pipeline data yet"
                description="Pipeline stage counts will appear once students apply to your postings."
              />
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={funnelData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="stage" tick={{ fill: '#475569', fontSize: 11 }} axisLine={{ stroke: '#E2E8F0' }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#475569', fontSize: 11 }} axisLine={{ stroke: '#E2E8F0' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="candidates" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={42} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Active Internship Postings Table */}
      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-blue-600" />
            <span>Active Internship Listings</span>
          </div>
          <Link
            to="/company/internships"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline inline-flex items-center gap-0.5"
          >
            <span>Manage All Postings</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Job ID</th>
                <th>Internship Title</th>
                <th>Location</th>
                <th>Work Mode</th>
                <th>Stipend</th>
                <th>Vacancies</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {activePostings.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      icon={Briefcase}
                      title="No internship postings created yet"
                      description="Publish your first internship role to begin receiving student applications."
                      action={
                        <Link to="/company/internships/create" className="portal-btn portal-btn-primary text-xs">
                          Create First Listing
                        </Link>
                      }
                    />
                  </td>
                </tr>
              ) : (
                activePostings.map((item) => (
                  <tr key={item.id}>
                    <td className="font-mono text-xs text-slate-500">INT-{String(item.id).padStart(4, '0')}</td>
                    <td className="font-semibold text-navy-900">
                      <Link to={`/internships/${item.id}`} className="hover:text-blue-600 hover:underline">
                        {item.title}
                      </Link>
                    </td>
                    <td className="text-slate-600">{item.location}</td>
                    <td>
                      <StatusBadge status={item.workMode} size="sm" />
                    </td>
                    <td className="font-semibold text-emerald-700 tabular-nums">
                      {item.stipendMin ? `₹${item.stipendMin.toLocaleString()}/mo` : 'Unpaid'}
                    </td>
                    <td className="tabular-nums">{item.openings || 1}</td>
                    <td>
                      <StatusBadge status={item.status} size="sm" />
                    </td>
                    <td className="text-right space-x-2 whitespace-nowrap">
                      <Link
                        to={`/company/internships/${item.id}/edit`}
                        className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs"
                      >
                        Edit
                      </Link>
                      <Link
                        to="/company/applicants"
                        className="portal-btn portal-btn-primary py-1 px-2.5 text-xs"
                      >
                        Applicants
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Student Applicants Table */}
      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600" />
            <span>Recent Student Applicants</span>
          </div>
          <Link
            to="/company/applicants"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline inline-flex items-center gap-0.5"
          >
            <span>View All Applicants</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>App ID</th>
                <th>Candidate Name</th>
                <th>Applied Position</th>
                <th>College & Degree</th>
                <th>Applied Date</th>
                <th>Current Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {recentApplicants.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      icon={Users}
                      title="No applicant submissions yet"
                      description="Candidate applications will appear here as students apply."
                    />
                  </td>
                </tr>
              ) : (
                recentApplicants.map((app) => (
                  <tr key={app.id}>
                    <td className="font-mono text-xs text-slate-500">APP-{String(app.id).padStart(4, '0')}</td>
                    <td className="font-semibold text-navy-900">
                      <Link to={`/company/applicants/${app.id}`} className="hover:text-blue-600 hover:underline">
                        {app.studentName}
                      </Link>
                    </td>
                    <td className="text-slate-700">{app.internshipTitle}</td>
                    <td className="text-slate-600">
                      {app.studentCollege || 'Engineering Student'} ({app.studentDegree || 'B.Tech'})
                    </td>
                    <td className="text-xs text-slate-500 tabular-nums">
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </td>
                    <td>
                      <StatusBadge status={app.status} size="sm" />
                    </td>
                    <td className="text-right">
                      <Link
                        to={`/company/applicants/${app.id}`}
                        className="portal-btn portal-btn-primary py-1.5 px-3 text-xs"
                      >
                        Review Dossier
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
