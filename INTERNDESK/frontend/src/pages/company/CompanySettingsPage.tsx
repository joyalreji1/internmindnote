import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { PageHeader } from '@/components/common/UiPrimitives';
import { StatusBadge } from '@/components/common/Badge';
import { CheckCircle2, Settings } from 'lucide-react';

export const CompanySettingsPage: React.FC = () => {
  const { user } = useAuth();
  const [success, setSuccess] = useState(false);
  const [applicantAlerts, setApplicantAlerts] = useState(true);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employer Recruiter Settings"
        subtitle="Manage recruiter access parameters, application notifications, and credentials"
        icon={Settings}
      />

      {success && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="font-medium">Settings saved successfully.</span>
        </div>
      )}

      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub">Authorized Recruiter Account Overview</div>

        <table className="portal-table">
          <tbody>
            <tr>
              <td className="w-1/3 font-semibold bg-slate-50 text-slate-600">Recruiter Name</td>
              <td className="font-semibold text-navy-900">{user?.fullName}</td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Official Contact Email</td>
              <td>{user?.email}</td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Assigned System Role</td>
              <td>
                <StatusBadge status={user?.role || 'COMPANY'} size="sm" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub">Notification Preferences</div>

        <form onSubmit={handleSave} className="p-5 space-y-4 text-sm">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={applicantAlerts}
              onChange={(e) => setApplicantAlerts(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-slate-700">
              Send email alerts whenever a student candidate applies for your published internships
            </span>
          </label>

          <div className="pt-2">
            <button type="submit" className="portal-btn portal-btn-primary">
              Save Preferences
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
