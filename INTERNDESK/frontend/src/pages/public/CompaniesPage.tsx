import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/services/api';
import { Company } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { PageHeader, EmptyState } from '@/components/common/UiPrimitives';
import { Building2, Search, MapPin, Loader2 } from 'lucide-react';

export const CompaniesPage: React.FC = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchCompanies = async (query?: string) => {
    setLoading(true);
    try {
      const res = await api.getCompanies({ query, size: 25 });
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
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCompanies(searchQuery.trim());
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <PageHeader
          title="Registered Employer Directory"
          subtitle="Verified corporate recruitment partners and industrial training providers"
          icon={Building2}
          badge={`${companies.length} Organizations`}
        />

        <div className="portal-card p-4 sm:p-5">
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5 max-w-2xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search companies by organization name, industry, or location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="portal-input pl-9"
              />
            </div>
            <button type="submit" className="portal-btn portal-btn-primary">
              <Search className="w-4 h-4" />
              <span>Search</span>
            </button>
          </form>
        </div>

        <div className="portal-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Reg. ID</th>
                  <th>Organization Name</th>
                  <th>Industry Sector</th>
                  <th>Headquarters / Location</th>
                  <th>Verification</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12">
                      <div className="flex flex-col items-center gap-2 text-slate-500">
                        <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                        <span>Loading employer directory...</span>
                      </div>
                    </td>
                  </tr>
                ) : companies.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState
                        icon={Building2}
                        title="No companies match your search"
                        description="Try searching with a different organization name, industry, or city."
                      />
                    </td>
                  </tr>
                ) : (
                  companies.map((c) => (
                    <tr key={c.id}>
                      <td className="font-mono text-xs text-slate-500">CMP-{String(c.id).padStart(4, '0')}</td>
                      <td className="font-semibold text-navy-900">
                        <Link to={`/companies/${c.id}`} className="hover:text-blue-600 hover:underline">
                          {c.companyName}
                        </Link>
                      </td>
                      <td className="text-slate-600">{c.industry || 'Technology'}</td>
                      <td>
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {c.city ? `${c.city}${c.state ? `, ${c.state}` : ''}` : 'Multiple Locations'}
                        </span>
                      </td>
                      <td>
                        <StatusBadge status={c.verificationStatus} size="sm" />
                      </td>
                      <td className="text-right">
                        <Link
                          to={`/companies/${c.id}`}
                          className="portal-btn portal-btn-primary py-1.5 px-3 text-xs"
                        >
                          View Profile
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
    </div>
  );
};
