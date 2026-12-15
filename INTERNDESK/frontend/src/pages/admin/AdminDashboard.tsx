import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/services/api';
import { AdminDashboardData } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { PageHeader, StatCard, LoadingState, EmptyState } from '@/components/common/UiPrimitives';
import {
  ShieldCheck,
  Users,
  Building2,
  Briefcase,
  FileCheck,
  ChevronRight,
  CheckCircle2,
  CreditCard,
  BarChart3,
  PieChart as PieChartIcon,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

export const AdminDashboard: React.FC = () => {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [pendingCompanies, setPendingCompanies] = useState<any[]>([]);
  const [recentApplications, setRecentApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes, compRes, appRes] = await Promise.all([
          api.getAdminDashboard(),
          api.getAdminCompanies(undefined, 'PENDING', 0, 5),
          api.getAdminApplications(undefined, 0, 5),
        ]);
        setData(dashRes);
        const list = compRes.content || compRes || [];
        setPendingCompanies(Array.isArray(list) ? list : []);
        const apps = appRes.content || appRes || [];
        setRecentApplications(Array.isArray(apps) ? apps : []);
      } catch (err) {
        console.error('Failed to load admin dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return <LoadingState message="Loading institutional administrator dashboard..." />;
  }

  const categoryData = data?.internshipsByCategory
    ? Object.entries(data.internshipsByCategory).map(([category, count]) => ({
        category,
        count,
      }))
    : [];

  const freeCount = data?.freeInternships ?? data?.freeInternshipCount ?? 0;
  const paidCount = data?.paidInternships ?? data?.paidInternshipCount ?? 0;
  const typeMixData =
    freeCount + paidCount > 0
      ? [
          { name: 'Free Internships', value: freeCount, color: '#059669' },
          { name: 'Paid Internships', value: paidCount, color: '#2563EB' },
        ]
      : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Institutional Administration & Governance"
        subtitle="Campus-wide monitoring, corporate verification desk, and compliance audit"
        icon={ShieldCheck}
        badge="System Operational"
        actions={
          <Link to="/admin/reports" className="portal-btn portal-btn-primary">
            <span>Export Reports</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        }
      />

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Registered Students"
          value={data?.totalStudents || 0}
          sublabel="Enrolled candidates"
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="Registered Companies"
          value={data?.totalCompanies || 0}
          sublabel={`${data?.pendingCompanyVerifications || 0} awaiting verification`}
          icon={Building2}
          tone="navy"
        />
        <StatCard
          label="Active Internships"
          value={data?.totalInternships || 0}
          sublabel={
            (data?.freeInternships ?? data?.freeInternshipCount) !== undefined
              ? `${freeCount} Free · ${paidCount} Paid`
              : 'Published opportunities'
          }
          icon={Briefcase}
          tone="emerald"
        />
        <StatCard
          label="Platform Revenue"
          value={`₹${(data?.totalPaymentVolume ?? data?.totalPlatformRevenue ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
          sublabel={`${data?.pendingRefundsCount || 0} pending refund requests`}
          icon={CreditCard}
          tone="indigo"
        />
      </div>

      {/* Analytics Row: Internships by Category + Free/Paid Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 portal-card overflow-hidden flex flex-col">
          <div className="portal-header-sub flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              <span>Internships by Domain Category</span>
            </div>
            <span className="text-xs text-slate-500">
              {data?.totalApplications || 0} Total Applications
            </span>
          </div>

          <div className="p-5 flex-1 min-h-[240px]">
            {categoryData.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No category metrics available"
                description="Category breakdown will display once internships are published."
              />
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="category" tick={{ fill: '#475569', fontSize: 11 }} axisLine={{ stroke: '#E2E8F0' }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#475569', fontSize: 11 }} axisLine={{ stroke: '#E2E8F0' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill="#0F2942" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        <div className="portal-card overflow-hidden flex flex-col">
          <div className="portal-header-sub flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-blue-600" />
            <span>Free vs Paid Distribution</span>
          </div>
          <div className="p-4 flex-1 flex items-center justify-center min-h-[220px]">
            {typeMixData.length === 0 ? (
              <EmptyState
                icon={PieChartIcon}
                title="No internship mix data"
                description="Free vs paid ratio will appear here."
              />
            ) : (
              <div className="w-full h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={typeMixData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={4}
                    >
                      {typeMixData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pending Company Verifications Queue */}
      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-600" />
            <span>Pending Employer Verifications</span>
          </div>
          <Link
            to="/admin/companies"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline inline-flex items-center gap-0.5"
          >
            <span>Open Verification Desk</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Reg. ID</th>
                <th>Company Name</th>
                <th>Industry Sector</th>
                <th>Location</th>
                <th>Current Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {pendingCompanies.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={CheckCircle2}
                      title="All verification requests cleared"
                      description="There are no pending company verification requests in the queue."
                    />
                  </td>
                </tr>
              ) : (
                pendingCompanies.map((c) => (
                  <tr key={c.id}>
                    <td className="font-mono text-xs text-slate-500">CMP-{String(c.id).padStart(4, '0')}</td>
                    <td className="font-semibold text-navy-900">{c.companyName}</td>
                    <td className="text-slate-600">{c.industry}</td>
                    <td className="text-slate-600">{c.location}</td>
                    <td>
                      <StatusBadge status={c.verificationStatus} size="sm" />
                    </td>
                    <td className="text-right">
                      <Link to="/admin/companies" className="portal-btn portal-btn-primary py-1.5 px-3 text-xs">
                        Review
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Platform Applications */}
      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-blue-600" />
            <span>Recent Platform Applications</span>
          </div>
          <Link
            to="/admin/applications"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline inline-flex items-center gap-0.5"
          >
            <span>View All Applications</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>App ID</th>
                <th>Student Candidate</th>
                <th>Position Title</th>
                <th>Hiring Company</th>
                <th>Applied Date</th>
                <th>Workflow Stage</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {recentApplications.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      icon={FileCheck}
                      title="No application activity recorded"
                      description="Platform-wide student applications will appear here."
                    />
                  </td>
                </tr>
              ) : (
                recentApplications.map((app) => (
                  <tr key={app.id}>
                    <td className="font-mono text-xs text-slate-500">APP-{String(app.id).padStart(4, '0')}</td>
                    <td className="font-semibold text-slate-900">{app.studentName}</td>
                    <td className="font-medium text-navy-900">{app.internshipTitle}</td>
                    <td className="text-slate-600">{app.companyName}</td>
                    <td className="text-xs text-slate-500 tabular-nums">
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </td>
                    <td>
                      <StatusBadge status={app.status} size="sm" />
                    </td>
                    <td className="text-right">
                      <Link
                        to="/admin/applications"
                        className="portal-btn portal-btn-secondary py-1.5 px-3 text-xs"
                      >
                        Inspect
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
