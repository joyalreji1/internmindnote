import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '@/services/api';
import { Internship } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { PageHeader, EmptyState } from '@/components/common/UiPrimitives';
import {
  Search,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Loader2,
  MapPin,
} from 'lucide-react';

export const InternshipsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [internships, setInternships] = useState<Internship[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const query = searchParams.get('query') || '';
  const category = searchParams.get('category') || '';
  const workMode = searchParams.get('workMode') || '';
  const location = searchParams.get('location') || '';
  const minStipend = searchParams.get('minStipend') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = parseInt(searchParams.get('page') || '0', 10);

  const [inputQuery, setInputQuery] = useState(query);

  const fetchInternships = async () => {
    setLoading(true);
    try {
      const res = await api.getInternships({
        query: query || undefined,
        category: category || undefined,
        workMode: workMode || undefined,
        location: location || undefined,
        minStipend: minStipend ? Number(minStipend) : undefined,
        sort,
        page,
        size: 10,
      });

      const list = res.content || res || [];
      setInternships(Array.isArray(list) ? list : []);
      setTotalElements(res.totalElements || (Array.isArray(list) ? list.length : 0));
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      console.error('Failed to load internships:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInternships();
  }, [query, category, workMode, location, minStipend, sort, page]);

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) {
      next.set(key, val);
    } else {
      next.delete(key);
    }
    next.set('page', '0');
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam('query', inputQuery.trim());
  };

  const handleReset = () => {
    setInputQuery('');
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <PageHeader
          title="Internship Opportunities Directory"
          subtitle="Browse approved vacancies from verified corporate recruitment partners"
          icon={Briefcase}
          badge={`${totalElements} Available`}
        />

        {/* Filter Card */}
        <div className="portal-card p-4 sm:p-5">
          <form onSubmit={handleSearchSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6">
                <label className="portal-label">Search Keywords (Title, Skills, Company)</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={inputQuery}
                      onChange={(e) => setInputQuery(e.target.value)}
                      placeholder="e.g. Java Backend, React, Data Engineer..."
                      className="portal-input pl-9"
                    />
                  </div>
                  <button type="submit" className="portal-btn portal-btn-primary shrink-0">
                    <Search className="w-4 h-4" />
                    <span>Search</span>
                  </button>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="portal-label">Work Mode</label>
                <select
                  value={workMode}
                  onChange={(e) => updateParam('workMode', e.target.value)}
                  className="portal-input"
                >
                  <option value="">All Modes</option>
                  <option value="REMOTE">Remote</option>
                  <option value="HYBRID">Hybrid</option>
                  <option value="ONSITE">Onsite</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="portal-label">Min. Monthly Stipend</label>
                <select
                  value={minStipend}
                  onChange={(e) => updateParam('minStipend', e.target.value)}
                  className="portal-input"
                >
                  <option value="">Any Stipend</option>
                  <option value="10000">₹10,000 / mo</option>
                  <option value="15000">₹15,000 / mo</option>
                  <option value="25000">₹25,000 / mo</option>
                  <option value="35000">₹35,000 / mo</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="portal-label">Sort Results</label>
                <select
                  value={sort}
                  onChange={(e) => updateParam('sort', e.target.value)}
                  className="portal-input"
                >
                  <option value="newest">Newest First</option>
                  <option value="stipend_high">Highest Stipend</option>
                  <option value="deadline">Approaching Deadline</option>
                </select>
              </div>
            </div>

            {(query || workMode || minStipend || location) && (
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Active filters:{' '}
                  <strong className="text-slate-800">
                    {[query && `"${query}"`, workMode, minStipend && `₹${minStipend}+`].filter(Boolean).join(' · ')}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-rose-600 hover:underline flex items-center gap-1 font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear All Filters</span>
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Results Table */}
        <div className="portal-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Notice ID</th>
                  <th>Internship Title</th>
                  <th>Company</th>
                  <th>Location</th>
                  <th>Work Mode</th>
                  <th>Duration</th>
                  <th>Stipend</th>
                  <th>Deadline</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="text-center py-12">
                      <div className="flex flex-col items-center gap-2 text-slate-500">
                        <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                        <span>Searching available internships...</span>
                      </div>
                    </td>
                  </tr>
                ) : internships.length === 0 ? (
                  <tr>
                    <td colSpan={9}>
                      <EmptyState
                        icon={Briefcase}
                        title="No internships matched your criteria"
                        description="Try adjusting your search keywords, stipend threshold, or work mode filters."
                        action={
                          <button type="button" onClick={handleReset} className="portal-btn portal-btn-secondary">
                            Reset Filters
                          </button>
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  internships.map((item) => (
                    <tr key={item.id}>
                      <td className="font-mono text-xs text-slate-500">INT-{String(item.id).padStart(4, '0')}</td>
                      <td className="font-semibold text-navy-900">
                        <Link to={`/internships/${item.id}`} className="hover:text-blue-600 hover:underline">
                          {item.title}
                        </Link>
                      </td>
                      <td className="font-medium text-slate-700">{item.companyName}</td>
                      <td>
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {item.location || 'Remote'}
                        </span>
                      </td>
                      <td>
                        <StatusBadge status={item.workMode} size="sm" />
                      </td>
                      <td className="text-slate-600">{item.durationMonths || 3} Months</td>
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
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
              <button
                disabled={page <= 0}
                onClick={() => updateParam('page', String(page - 1))}
                className="portal-btn portal-btn-secondary py-1.5 px-3 text-xs"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
              <span className="font-medium text-slate-600">
                Page <strong className="text-navy-900">{page + 1}</strong> of{' '}
                <strong className="text-navy-900">{totalPages}</strong>
              </span>
              <button
                disabled={page >= totalPages - 1}
                onClick={() => updateParam('page', String(page + 1))}
                className="portal-btn portal-btn-secondary py-1.5 px-3 text-xs"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
