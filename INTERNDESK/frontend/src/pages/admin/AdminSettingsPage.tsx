import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { PageHeader } from '@/components/common/UiPrimitives';
import { StatusBadge } from '@/components/common/Badge';
import { CheckCircle2, Settings } from 'lucide-react';

export const AdminSettingsPage: React.FC = () => {
  const { user } = useAuth();
  const [success, setSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Institutional Platform Configuration"
        subtitle="Database specifications, authentication policies, and college system parameters"
        icon={Settings}
      />

      {success && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="font-medium">Configuration parameters updated successfully.</span>
        </div>
      )}

      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub">Backend & Relational Database Specifications</div>

        <table className="portal-table">
          <tbody>
            <tr>
              <td className="w-1/3 font-semibold bg-slate-50 text-slate-600">Database Engine</td>
              <td className="font-mono text-xs text-navy-900 font-semibold">
                MySQL 8.0 (InnoDB, utf8mb4_unicode_ci)
              </td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Zero-Config Fallback Profile</td>
              <td className="font-mono text-xs">Embedded H2 In-Memory (MODE=MySQL)</td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Database Migrations</td>
              <td className="font-mono text-xs">Flyway (V1–V3 Schema & Payment Migrations)</td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Java Backend Stack</td>
              <td className="font-mono text-xs">Java 17 + Spring Boot 3.2.5 + Spring Security</td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Authentication Mechanism</td>
              <td className="font-mono text-xs">Stateless JWT (HMAC-SHA256) + BCrypt Password Hasher</td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Academic Course Assignment</td>
              <td className="font-semibold text-emerald-700">
                B.Tech Computer Science & Engineering (S3 Java Mini Project)
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub">Current Administrator Session</div>

        <table className="portal-table">
          <tbody>
            <tr>
              <td className="w-1/3 font-semibold bg-slate-50 text-slate-600">Administrator Name</td>
              <td className="font-semibold text-navy-900">{user?.fullName}</td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">Registered Email</td>
              <td>{user?.email}</td>
            </tr>
            <tr>
              <td className="font-semibold bg-slate-50 text-slate-600">System Role</td>
              <td>
                <StatusBadge status={user?.role || 'ADMIN'} size="sm" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub">Campus Recruitment Policies</div>

        <form onSubmit={handleSave} className="p-5 space-y-4 text-sm">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              defaultChecked
              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-slate-700">
              Enforce corporate accreditation before publishing internship postings to students
            </span>
          </label>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              defaultChecked
              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-slate-700">
              Strict duplicate application prevention (One application per student per internship)
            </span>
          </label>

          <div className="pt-2">
            <button type="submit" className="portal-btn portal-btn-primary">
              Update Policy
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
