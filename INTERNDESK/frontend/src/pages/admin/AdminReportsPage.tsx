import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { PageHeader, StatCard, LoadingState } from '@/components/common/UiPrimitives';
import {
  FileSpreadsheet,
  Download,
  Building2,
  Users,
  Briefcase,
  FileCheck,
} from 'lucide-react';

export const AdminReportsPage: React.FC = () => {
  const [report, setReport] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const data = await api.getAdminReportsSummary();
        setReport(data);
      } catch (err) {
        console.error('Failed to load reports summary:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, []);

  const handleExport = async (type: 'students' | 'companies' | 'internships' | 'applications') => {
    setDownloading(type);
    try {
      await api.exportCsv(type);
    } catch (err: any) {
      alert(err.message || 'Failed to export CSV report');
    } finally {
      setDownloading(null);
    }
  };

  if (loading) {
    return <LoadingState message="Generating institutional reporting summaries..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Institutional Reports & CSV Data Exports"
        subtitle="Generate and export relational database archives for college academic audit and accreditation"
        icon={FileSpreadsheet}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Enrolled Students"
          value={report?.totalStudents || 0}
          sublabel="Verified profiles"
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="Registered Companies"
          value={report?.totalCompanies || 0}
          sublabel="Corporate partners"
          icon={Building2}
          tone="navy"
        />
        <StatCard
          label="Active Internships"
          value={report?.totalInternships || 0}
          sublabel="Published openings"
          icon={Briefcase}
          tone="emerald"
        />
        <StatCard
          label="Total Applications"
          value={report?.totalApplications || 0}
          sublabel="Workflow submissions"
          icon={FileCheck}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="portal-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-navy-900">Student Registry Export</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Export complete register of students, university roll numbers, degrees, departments, graduation years, and CGPA scores.
            </p>
          </div>
          <button
            onClick={() => handleExport('students')}
            disabled={downloading === 'students'}
            className="portal-btn portal-btn-primary w-full"
          >
            <Download className="w-4 h-4" />
            <span>{downloading === 'students' ? 'Exporting...' : 'Export Students CSV'}</span>
          </button>
        </div>

        <div className="portal-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
                <Building2 className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-navy-900">Corporate Employer Directory Export</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Export list of all registered corporate employers, contact coordinators, industry domains, headquarters, and verification standings.
            </p>
          </div>
          <button
            onClick={() => handleExport('companies')}
            disabled={downloading === 'companies'}
            className="portal-btn portal-btn-primary w-full"
          >
            <Download className="w-4 h-4" />
            <span>{downloading === 'companies' ? 'Exporting...' : 'Export Companies CSV'}</span>
          </button>
        </div>

        <div className="portal-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
                <Briefcase className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-navy-900">Internship Postings Ledger Export</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Export comprehensive listings archive: job titles, stipends, duration, required skills, vacancies, and closing deadlines.
            </p>
          </div>
          <button
            onClick={() => handleExport('internships')}
            disabled={downloading === 'internships'}
            className="portal-btn portal-btn-primary w-full"
          >
            <Download className="w-4 h-4" />
            <span>{downloading === 'internships' ? 'Exporting...' : 'Export Internships CSV'}</span>
          </button>
        </div>

        <div className="portal-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center">
                <FileCheck className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-navy-900">Campus Applications Master Ledger</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Export complete application tracking dataset: candidate mapping, applied roles, current workflow status, and decision timestamps.
            </p>
          </div>
          <button
            onClick={() => handleExport('applications')}
            disabled={downloading === 'applications'}
            className="portal-btn portal-btn-primary w-full"
          >
            <Download className="w-4 h-4" />
            <span>{downloading === 'applications' ? 'Exporting...' : 'Export Applications CSV'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
