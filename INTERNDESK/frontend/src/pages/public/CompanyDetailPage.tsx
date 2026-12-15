import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '@/services/api';
import { StatusBadge } from '@/components/common/Badge';
import { LoadingState, EmptyState } from '@/components/common/UiPrimitives';
import { Building2, ChevronLeft, Globe, MapPin, Briefcase } from 'lucide-react';

export const CompanyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [company, setCompany] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCompany = async () => {
      try {
        if (!id) return;
        const data = await api.getCompany(Number(id));
        setCompany(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load company profile');
      } finally {
        setLoading(false);
      }
    };
    fetchCompany();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <LoadingState message="Loading employer profile..." />
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
          {error || 'Company not found.'}
        </div>
        <Link to="/companies" className="inline-flex items-center gap-1 text-xs text-blue-600 font-semibold hover:underline">
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Back to Directory</span>
        </Link>
      </div>
    );
  }

  const internships: any[] = company.internships || [];

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-5">
        <div>
          <Link
            to="/companies"
            className="text-xs text-blue-600 font-semibold hover:underline inline-flex items-center gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Back to Employer Directory</span>
          </Link>
        </div>

        <div className="bg-navy-900 text-white px-6 py-5 rounded-xl border border-navy-800 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6 text-blue-200" />
            </div>
            <div>
              <div className="text-[11px] text-blue-200 font-mono">CMP-{String(company.id).padStart(4, '0')}</div>
              <h1 className="text-xl font-bold tracking-tight mt-0.5">{company.companyName}</h1>
              <p className="text-xs text-slate-300 mt-0.5">{company.tagline || company.industry}</p>
            </div>
          </div>
          <StatusBadge status={company.verificationStatus} size="md" />
        </div>

        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub">Organization Profile & Information</div>
          <table className="portal-table">
            <tbody>
              <tr>
                <td className="w-1/4 font-semibold bg-slate-50 text-slate-600">Industry Sector</td>
                <td className="w-1/4 font-medium">{company.industry || 'Information Technology'}</td>
                <td className="w-1/4 font-semibold bg-slate-50 text-slate-600">Location</td>
                <td className="w-1/4">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {company.location || 'Not Specified'}
                  </span>
                </td>
              </tr>
              <tr>
                <td className="font-semibold bg-slate-50 text-slate-600">Organization Size</td>
                <td>{company.companySize ? company.companySize.replace(/_/g, ' ') : 'Mid-Sized'}</td>
                <td className="font-semibold bg-slate-50 text-slate-600">Official Website</td>
                <td>
                  {company.website ? (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>{company.website}</span>
                    </a>
                  ) : (
                    'Not Provided'
                  )}
                </td>
              </tr>
            </tbody>
          </table>

          {company.description && (
            <div className="p-5 border-t border-slate-200 text-sm text-slate-700 leading-relaxed">
              <h3 className="text-xs font-bold text-navy-900 uppercase tracking-wide mb-1.5">Company Overview</h3>
              <p>{company.description}</p>
            </div>
          )}
        </div>

        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub flex items-center justify-between">
            <span>Active Internship Postings</span>
            <span className="text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
              {internships.length} Open
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Job Title</th>
                  <th>Location</th>
                  <th>Work Mode</th>
                  <th>Stipend</th>
                  <th>Duration</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {internships.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState
                        icon={Briefcase}
                        title="No active postings listed"
                        description="This organization does not have open internship positions right now."
                      />
                    </td>
                  </tr>
                ) : (
                  internships.map((int: any) => (
                    <tr key={int.id}>
                      <td className="font-semibold text-navy-900">
                        <Link to={`/internships/${int.id}`} className="hover:text-blue-600 hover:underline">
                          {int.title}
                        </Link>
                      </td>
                      <td className="text-slate-600">{int.location}</td>
                      <td>
                        <StatusBadge status={int.workMode} size="sm" />
                      </td>
                      <td className="font-semibold text-emerald-700 tabular-nums">
                        {int.stipendAmount ? `₹${int.stipendAmount.toLocaleString()}/mo` : 'Unpaid'}
                      </td>
                      <td className="text-slate-600">{int.durationMonths} Months</td>
                      <td className="text-right">
                        <Link
                          to={`/internships/${int.id}`}
                          className="portal-btn portal-btn-primary py-1.5 px-3 text-xs"
                        >
                          Details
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
