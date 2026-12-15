import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { StudentDashboardData } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { PageHeader, StatCard, LoadingState, EmptyState } from '@/components/common/UiPrimitives';
import {
  User,
  Briefcase,
  FileCheck,
  Clock,
  CheckCircle2,
  ChevronRight,
  Edit,
  LayoutDashboard,
  PieChart as PieChartIcon,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';

const STATUS_COLORS: Record<string, string> = {
  APPLIED: '#2563EB',
  UNDER_REVIEW: '#D97706',
  SHORTLISTED: '#0284C7',
  INTERVIEW: '#4F46E5',
  SELECTED: '#059669',
  PAYMENT_PENDING: '#F59E0B',
  ENROLLED: '#047857',
  REJECTED: '#DC2626',
  WITHDRAWN: '#64748B',
};

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.getStudentDashboard();
        setData(res);
      } catch (err) {
        console.error('Failed to load student dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return <LoadingState message="Loading student portal dashboard..." />;
  }

  const recentApps = data?.recentApplications || [];
  const recommended = data?.recommendedInternships || [];
  const completionPercent = data?.profileCompletionPercent ?? 85;

  const chartData = data?.applicationsByStatus
    ? Object.entries(data.applicationsByStatus)
        .filter(([, count]) => count > 0)
        .map(([status, count]) => ({
          name: status.replace(/_/g, ' '),
          status,
          value: count,
        }))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Dashboard"
        subtitle="Welcome to your centralized internship application workspace"
        icon={LayoutDashboard}
        badge="Session 2026–2027"
        actions={
          <Link to="/student/internships" className="portal-btn portal-btn-primary">
            <Briefcase className="w-4 h-4" />
            <span>Browse Internships</span>
          </Link>
        }
      />

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Opportunities"
          value={recommended.length > 0 ? `${recommended.length}+` : '10+'}
          sublabel="Available on portal"
          icon={Briefcase}
          tone="blue"
        />
        <StatCard
          label="Total Applications"
          value={data?.totalApplications || 0}
          sublabel="Submitted applications"
          icon={FileCheck}
          tone="navy"
        />
        <StatCard
          label="Under Review"
          value={data?.pendingApplications || 0}
          sublabel="Awaiting screening"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Shortlisted / Selected"
          value={data?.shortlistedApplications || 0}
          sublabel="Cleared stages"
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      {/* Profile Summary + Application Status Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 portal-card overflow-hidden flex flex-col justify-between">
          <div className="portal-header-sub flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-blue-600" />
              <span>Student Academic Profile Summary</span>
            </div>
            <Link
              to="/student/profile"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline inline-flex items-center gap-1"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </Link>
          </div>

          <div className="p-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Student Name
                </span>
                <span className="block font-bold text-navy-900 text-sm mt-1">
                  {user?.fullName || 'Student Candidate'}
                </span>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Institution
                </span>
                <span className="block font-semibold text-slate-800 text-sm mt-1">
                  College of Engineering
                </span>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Program & Department
                </span>
                <span className="block font-semibold text-slate-800 text-sm mt-1">
                  B.Tech — Computer Science
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-navy-900">Academic Profile Completion</span>
                <span className="font-bold text-blue-700 tabular-nums">{completionPercent}%</span>
              </div>
              <div className="w-full bg-white border border-blue-200 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-blue-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Keep your CGPA, semester, technical skills, and primary PDF resume updated for automated eligibility checks.
              </p>
            </div>
          </div>
        </div>

        {/* Status Distribution Chart */}
        <div className="portal-card overflow-hidden flex flex-col">
          <div className="portal-header-sub flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-blue-600" />
            <span>Application Status Breakdown</span>
          </div>
          <div className="p-4 flex-1 flex items-center justify-center min-h-[220px]">
            {chartData.length === 0 ? (
              <EmptyState
                icon={PieChartIcon}
                title="No application metrics yet"
                description="Apply to internships to view your stage breakdown."
              />
            ) : (
              <div className="w-full h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={3}
                    >
                      {chartData.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLORS[entry.status] || '#475569'}
                        />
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

      {/* Recent Applications Table */}
      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-blue-600" />
            <span>Recent Applications</span>
          </div>
          <Link
            to="/student/applications"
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
                <th>Internship Name</th>
                <th>Company Name</th>
                <th>Application Date</th>
                <th>Current Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {recentApps.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={FileCheck}
                      title="No applications submitted yet"
                      description="Browse open internships and submit your first application."
                      action={
                        <Link to="/student/internships" className="portal-btn portal-btn-primary text-xs">
                          Browse Available Openings
                        </Link>
                      }
                    />
                  </td>
                </tr>
              ) : (
                recentApps.map((app) => (
                  <tr key={app.id}>
                    <td className="font-mono text-xs text-slate-500">APP-{String(app.id).padStart(4, '0')}</td>
                    <td className="font-semibold text-navy-900">
                      <Link to={`/student/applications/${app.id}`} className="hover:text-blue-600 hover:underline">
                        {app.internshipTitle}
                      </Link>
                    </td>
                    <td className="font-medium text-slate-700">{app.companyName}</td>
                    <td className="text-xs text-slate-500 tabular-nums">
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </td>
                    <td>
                      <StatusBadge status={app.status} size="sm" />
                    </td>
                    <td className="text-right">
                      <Link
                        to={`/student/applications/${app.id}`}
                        className="portal-btn portal-btn-primary py-1.5 px-3 text-xs"
                      >
                        Track Status
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recommended Internships Table */}
      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-blue-600" />
            <span>Available Internships for Application</span>
          </div>
          <Link
            to="/student/internships"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline inline-flex items-center gap-0.5"
          >
            <span>Explore All Internships</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Notice ID</th>
                <th>Internship Title</th>
                <th>Company</th>
                <th>Location</th>
                <th>Work Mode</th>
                <th>Stipend</th>
                <th>Deadline</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {recommended.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      icon={Briefcase}
                      title="No active internships available"
                      description="Check back soon for new openings from verified employers."
                    />
                  </td>
                </tr>
              ) : (
                recommended.map((item) => (
                  <tr key={item.id}>
                    <td className="font-mono text-xs text-slate-500">INT-{String(item.id).padStart(4, '0')}</td>
                    <td className="font-semibold text-navy-900">
                      <Link to={`/internships/${item.id}`} className="hover:text-blue-600 hover:underline">
                        {item.title}
                      </Link>
                    </td>
                    <td className="font-medium text-slate-700">{item.companyName}</td>
                    <td className="text-slate-600">{item.location}</td>
                    <td>
                      <StatusBadge status={item.workMode} size="sm" />
                    </td>
                    <td className="font-semibold text-emerald-700 tabular-nums">
                      {item.stipendMin ? `₹${item.stipendMin.toLocaleString()}/mo` : 'Unpaid'}
                    </td>
                    <td className="text-xs text-slate-500 tabular-nums">
                      {item.applicationDeadline ? new Date(item.applicationDeadline).toLocaleDateString() : 'Rolling'}
                    </td>
                    <td className="text-right">
                      <Link
                        to={`/internships/${item.id}`}
                        className="portal-btn portal-btn-primary py-1.5 px-3 text-xs whitespace-nowrap"
                      >
                        View & Apply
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
