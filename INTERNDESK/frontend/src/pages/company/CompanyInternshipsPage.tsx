import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/services/api';
import { StatusBadge } from '@/components/common/Badge';
import { PageHeader, EmptyState } from '@/components/common/UiPrimitives';
import {
  Briefcase,
  PlusCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

export const CompanyInternshipsPage: React.FC = () => {
  const [internships, setInternships] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const fetchPostings = async () => {
    setLoading(true);
    try {
      const res = await api.getMyCompanyInternships(0, 50);
      const list = res.content || res || [];
      setInternships(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load company postings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPostings();
  }, []);

  const handleDelete = async (id: number, title: string) => {
    if (!window.confirm(`Are you sure you want to close / delete "${title}"?`)) return;
    try {
      await api.deleteInternship(id);
      setMsg(`Listing "${title}" closed successfully.`);
      fetchPostings();
    } catch (err: any) {
      alert(err.message || 'Failed to delete internship');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Company Internship Listings"
        subtitle="Create, update, and manage vacancies offered by your organization"
        icon={Briefcase}
        badge={`${internships.length} Listings`}
        actions={
          <Link to="/company/internships/create" className="portal-btn portal-btn-primary">
            <PlusCircle className="w-4 h-4" />
            <span>Post New Opening</span>
          </Link>
        }
      />

      {msg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="font-medium">{msg}</span>
        </div>
      )}

      <div className="portal-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Job ID</th>
                <th>Internship Title</th>
                <th>Location</th>
                <th>Work Mode</th>
                <th>Duration</th>
                <th>Stipend</th>
                <th>Positions</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      <span>Loading company postings...</span>
                    </div>
                  </td>
                </tr>
              ) : internships.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <EmptyState
                      icon={Briefcase}
                      title="No internship postings created yet"
                      description="Create your first internship vacancy to start attracting student candidates."
                      action={
                        <Link to="/company/internships/create" className="portal-btn portal-btn-primary text-xs">
                          Publish New Vacancy
                        </Link>
                      }
                    />
                  </td>
                </tr>
              ) : (
                internships.map((int) => (
                  <tr key={int.id}>
                    <td className="font-mono text-xs text-slate-500">INT-{String(int.id).padStart(4, '0')}</td>
                    <td className="font-semibold text-navy-900">
                      <Link to={`/internships/${int.id}`} className="hover:text-blue-600 hover:underline">
                        {int.title}
                      </Link>
                    </td>
                    <td className="text-slate-600">{int.location}</td>
                    <td>
                      <StatusBadge status={int.workMode} size="sm" />
                    </td>
                    <td className="text-slate-600">{int.durationMonths || 3} Months</td>
                    <td className="font-semibold text-emerald-700 tabular-nums">
                      {(int.stipendMin || int.stipendAmount)
                        ? `₹${(int.stipendMin ?? int.stipendAmount).toLocaleString()}/mo`
                        : 'Unpaid'}
                    </td>
                    <td className="tabular-nums">{int.openings ?? int.vacancies ?? 1}</td>
                    <td>
                      <StatusBadge status={int.status} size="sm" />
                    </td>
                    <td className="text-right space-x-2 whitespace-nowrap">
                      <Link
                        to={`/company/internships/${int.id}/edit`}
                        className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(int.id, int.title)}
                        className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                      >
                        Close
                      </button>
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
