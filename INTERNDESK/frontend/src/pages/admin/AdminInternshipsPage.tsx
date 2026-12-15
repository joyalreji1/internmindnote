import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { StatusBadge } from '@/components/common/Badge';
import { PageHeader, EmptyState } from '@/components/common/UiPrimitives';
import { Briefcase, Search, Loader2 } from 'lucide-react';

export const AdminInternshipsPage: React.FC = () => {
  const [internships, setInternships] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page] = useState(0);

  const fetchInternships = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminInternships(searchTerm || undefined, statusFilter || undefined, page, 50);
      const list = res.content || res || [];
      setInternships(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load internships:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInternships();
  }, [statusFilter, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchInternships();
  };

  const handleToggleStatus = async (id: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'CLOSED' : 'ACTIVE';
    try {
      await api.updateInternshipStatusAdmin(id, nextStatus);
      fetchInternships();
    } catch (err: any) {
      alert(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async (id: number, title: string) => {
    if (!window.confirm(`Permanently remove internship "${title}"?`)) return;
    try {
      await api.deleteInternshipAdmin(id);
      fetchInternships();
    } catch (err: any) {
      alert(err.message || 'Failed to delete internship');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Internship Listings Moderation Desk"
        subtitle="Institutional oversight of published openings, vacancies, and closing dates"
        icon={Briefcase}
        badge={`${internships.length} Postings`}
      />

      <div className="portal-card p-4">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by title, hiring company, or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="portal-input pl-9"
              />
            </div>
            <button type="submit" className="portal-btn portal-btn-primary shrink-0">
              <Search className="w-4 h-4" />
              <span>Search</span>
            </button>
          </div>

          <div className="sm:col-span-4">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="portal-input"
            >
              <option value="">All Moderation Statuses</option>
              <option value="ACTIVE">Active (Accepting Applications)</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
        </form>
      </div>

      <div className="portal-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Job ID</th>
                <th>Internship Title</th>
                <th>Type</th>
                <th>Hiring Company</th>
                <th>Location</th>
                <th>Work Mode</th>
                <th>Stipend / Fee</th>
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
                      <span>Retrieving internship listings...</span>
                    </div>
                  </td>
                </tr>
              ) : internships.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <EmptyState
                      icon={Briefcase}
                      title="No internship records found"
                      description="No listings match your current search or moderation status filter."
                    />
                  </td>
                </tr>
              ) : (
                internships.map((int) => {
                  const isPaid = int.internshipType === 'PAID' || Boolean(int.internshipFee && int.internshipFee > 0);
                  return (
                    <tr key={int.id}>
                      <td className="font-mono text-xs text-slate-500">INT-{String(int.id).padStart(4, '0')}</td>
                      <td className="font-semibold text-navy-900">{int.title}</td>
                      <td>
                        {isPaid ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold text-[11px] rounded-full">
                            Paid · ₹{int.internshipFee}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px] rounded-full">
                            Free
                          </span>
                        )}
                      </td>
                      <td className="font-medium text-slate-700">{int.companyName}</td>
                      <td className="text-slate-600">{int.location}</td>
                      <td>
                        <StatusBadge status={int.workMode} size="sm" />
                      </td>
                      <td className="font-semibold text-emerald-700 tabular-nums">
                        {isPaid
                          ? `Fee: ₹${int.internshipFee}`
                          : (int.stipendMin || int.stipendAmount)
                          ? `₹${(int.stipendMin ?? int.stipendAmount).toLocaleString()}/mo`
                          : 'Free'}
                      </td>
                      <td>
                        <StatusBadge status={int.status} size="sm" />
                      </td>
                      <td className="text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(int.id, int.status)}
                          className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs text-blue-600"
                        >
                          {int.status === 'ACTIVE' ? 'Close' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(int.id, int.title)}
                          className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                        >
                          Delete
                        </button>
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
  );
};
