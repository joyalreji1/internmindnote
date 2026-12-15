import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '@/services/api';
import { StatusBadge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { PageHeader, EmptyState } from '@/components/common/UiPrimitives';
import { Building2, Search, Loader2 } from 'lucide-react';

export const AdminCompaniesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const initialStatus = searchParams.get('status') || '';
  const initialQuery = searchParams.get('query') || '';

  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [searchTerm, setSearchTerm] = useState(initialQuery);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<any | null>(null);
  const [decisionStatus, setDecisionStatus] = useState<'VERIFIED' | 'REJECTED' | 'SUSPENDED'>('VERIFIED');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminCompanies(searchTerm || undefined, statusFilter || undefined, 0, 50);
      const list = res.content || res || [];
      setCompanies(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load companies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCompanies();
  };

  const handleOpenDecision = (company: any, decision: 'VERIFIED' | 'REJECTED' | 'SUSPENDED') => {
    setSelectedCompany(company);
    setDecisionStatus(decision);
    setRemarks('');
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleConfirmDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompany) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      await api.verifyCompany(
        selectedCompany.id,
        decisionStatus,
        remarks.trim() || undefined
      );
      setModalOpen(false);
      fetchCompanies();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update company verification status.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employer Accreditation & Verification Desk"
        subtitle="Review corporate credentials, legal registration, and grant campus recruitment access"
        icon={Building2}
        badge={`${companies.length} Employers`}
      />

      <div className="portal-card p-4">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by company name, industry, or city..."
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
              <option value="">All Verification Statuses</option>
              <option value="PENDING">Pending Review (Action Required)</option>
              <option value="VERIFIED">Verified / Accredited</option>
              <option value="REJECTED">Rejected</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>
        </form>
      </div>

      <div className="portal-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Company ID</th>
                <th>Organization Name</th>
                <th>Industry Sector</th>
                <th>Location</th>
                <th>Reg. / CIN</th>
                <th>Verification Status</th>
                <th className="text-right">Accreditation Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      <span>Retrieving company verification records...</span>
                    </div>
                  </td>
                </tr>
              ) : companies.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      icon={Building2}
                      title="No organization records found"
                      description="No companies match your search or verification status filter."
                    />
                  </td>
                </tr>
              ) : (
                companies.map((c) => (
                  <tr key={c.id}>
                    <td className="font-mono text-xs text-slate-500">CMP-{String(c.id).padStart(4, '0')}</td>
                    <td className="font-semibold text-navy-900">{c.companyName}</td>
                    <td className="text-slate-600">{c.industry || 'Technology'}</td>
                    <td className="text-slate-600">{c.location || 'India'}</td>
                    <td className="font-mono text-xs text-slate-500">{c.registrationNumber || '—'}</td>
                    <td>
                      <StatusBadge status={c.verificationStatus} size="sm" />
                    </td>
                    <td className="text-right space-x-2 whitespace-nowrap">
                      {c.verificationStatus !== 'VERIFIED' && (
                        <button
                          type="button"
                          onClick={() => handleOpenDecision(c, 'VERIFIED')}
                          className="portal-btn portal-btn-success py-1 px-2.5 text-xs"
                        >
                          Approve
                        </button>
                      )}

                      {c.verificationStatus === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => handleOpenDecision(c, 'REJECTED')}
                          className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                        >
                          Reject
                        </button>
                      )}

                      {c.verificationStatus === 'VERIFIED' && (
                        <button
                          type="button"
                          onClick={() => handleOpenDecision(c, 'SUSPENDED')}
                          className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                        >
                          Suspend
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedCompany && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={`Accreditation Decision: ${selectedCompany.companyName}`}
          description={`Decision Action: ${decisionStatus}`}
          maxWidth="sm"
        >
          <form onSubmit={handleConfirmDecision} className="space-y-4">
            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="portal-label">Administrative Auditor Remarks</label>
              <textarea
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Document justification for approval, rejection, or suspension..."
                className="portal-input"
              />
            </div>

            <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="portal-btn portal-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`portal-btn ${decisionStatus === 'VERIFIED' ? 'portal-btn-success' : 'portal-btn-danger'}`}
              >
                {submitting ? 'Recording...' : `Confirm ${decisionStatus}`}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
