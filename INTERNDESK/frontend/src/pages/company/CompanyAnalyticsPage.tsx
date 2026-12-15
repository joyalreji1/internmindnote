import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { CompanyDashboardData } from '@/types';
import { PageHeader, StatCard, LoadingState, EmptyState } from '@/components/common/UiPrimitives';
import { BarChart3, Users, Briefcase, Clock, TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export const CompanyAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<CompanyDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await api.getCompanyDashboard();
        setData(res);
      } catch (err) {
        console.error('Failed to load company analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return <LoadingState message="Loading hiring analytics data..." />;
  }

  const pipelineData = data?.applicantsByStatus
    ? Object.entries(data.applicantsByStatus).map(([status, count]) => ({
        stage: status.replace(/_/g, ' '),
        candidates: count,
      }))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recruitment Funnel & Candidate Metrics"
        subtitle="Quantitative analysis of applicant screening, shortlisting, and selection ratios"
        icon={BarChart3}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Candidates"
          value={data?.totalApplicants || 0}
          sublabel="Application volume"
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="Under Review"
          value={data?.pendingReviewCount || 0}
          sublabel="Pending action"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Active Openings"
          value={data?.totalActiveInternships || 0}
          sublabel="Published roles"
          icon={Briefcase}
          tone="emerald"
        />
        <StatCard
          label="Avg. per Listing"
          value={
            data?.totalActiveInternships
              ? ((data?.totalApplicants || 0) / data.totalActiveInternships).toFixed(1)
              : '0'
          }
          sublabel="Candidates / role"
          icon={TrendingUp}
          tone="navy"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="portal-card overflow-hidden flex flex-col">
          <div className="portal-header-sub">Recruitment Stage Distribution</div>
          <div className="p-5 flex-1">
            {pipelineData.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No pipeline metrics yet"
                description="Stage distribution chart will appear once applications arrive."
              />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pipelineData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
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

        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub">Stage-wise Breakdown Table</div>
          <div className="overflow-x-auto">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Recruitment Stage</th>
                  <th>Candidate Count</th>
                  <th>Share of Total</th>
                </tr>
              </thead>
              <tbody>
                {pipelineData.length === 0 ? (
                  <tr>
                    <td colSpan={3}>
                      <EmptyState
                        icon={Users}
                        title="No candidate records"
                        description="Applicant counts per stage will be summarized here."
                      />
                    </td>
                  </tr>
                ) : (
                  pipelineData.map((row) => {
                    const total = data?.totalApplicants || 1;
                    const pct = ((row.candidates / total) * 100).toFixed(1);
                    return (
                      <tr key={row.stage}>
                        <td className="font-semibold text-navy-900">{row.stage}</td>
                        <td className="font-bold tabular-nums">{row.candidates}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="w-24 bg-slate-100 rounded-full h-2 overflow-hidden">
                              <div className="bg-blue-600 h-full rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-xs font-medium text-slate-600 tabular-nums">{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
