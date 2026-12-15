import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { PageHeader } from '@/components/common/UiPrimitives';
import { StatusBadge } from '@/components/common/Badge';
import { Settings, CheckCircle2 } from 'lucide-react';

export const StudentSettingsPage: React.FC = () => {
  const { user } = useAuth();
  const [success, setSuccess] = useState(false);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [statusNotifications, setStatusNotifications] = useState(true);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Account & Preferences"
        subtitle="Manage account security, session credentials, and portal preferences"
        icon={Settings}
      />

      {success && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="font-medium">Account preferences saved successfully.</span>
        </div>
      )}

      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub">Student Account Dossier</div>
        <table className="portal-table">
          <tbody>
            <tr>
              <td className="w-1/3 font-semibold bg-slate-50 text-slate-600">Full Registered Name</td>
              <td className="font-semibold text-navy-900">{user?.fullName}</td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Registered Email Address</td>
              <td>{user?.email}</td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Portal System Role</td>
              <td>
                <StatusBadge status={user?.role || 'STUDENT'} size="sm" />
              </td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Account Security Status</td>
              <td>
                <StatusBadge status="ACTIVE" size="sm" />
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
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-slate-700">Receive application review and interview updates</span>
          </label>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={statusNotifications}
              onChange={(e) => setStatusNotifications(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-slate-700">Receive announcements when new internships matching your department are posted</span>
          </label>

          <div className="pt-2">
            <button type="submit" className="portal-btn portal-btn-primary">
              Update Preferences
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
