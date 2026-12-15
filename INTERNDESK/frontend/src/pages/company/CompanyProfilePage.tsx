import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { StatusBadge } from '@/components/common/Badge';
import { PageHeader, LoadingState } from '@/components/common/UiPrimitives';
import {
  Building2,
  Save,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export const CompanyProfilePage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [companySize, setCompanySize] = useState('MEDIUM');
  const [description, setDescription] = useState('');
  const [website, setWebsite] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [headquartersAddress, setHeadquartersAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('India');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('PENDING');

  const fetchProfile = async () => {
    try {
      const data = await api.getCompanyProfile();
      setCompanyName(data.companyName || '');
      setIndustry(data.industry || '');
      setCompanySize(data.companySize || 'MEDIUM');
      setDescription(data.description || '');
      setWebsite(data.website || '');
      setContactEmail(data.contactEmail || '');
      setContactPhone(data.contactPhone || '');
      setHeadquartersAddress(data.headquartersAddress || '');
      setCity(data.city || '');
      setState(data.state || '');
      setCountry(data.country || 'India');
      setRegistrationNumber(data.registrationNumber || '');
      setVerificationStatus(data.verificationStatus || 'PENDING');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load company profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      await api.updateCompanyProfile({
        companyName,
        industry,
        companySize,
        description,
        website,
        contactEmail,
        contactPhone,
        headquartersAddress,
        city,
        state,
        country,
        registrationNumber,
      });
      setSuccessMsg('Employer profile records updated successfully.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update company profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingState message="Loading employer profile records..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employer Organization Profile"
        subtitle="Maintain corporate identification, contact information, and verification status"
        icon={Building2}
        actions={<StatusBadge status={verificationStatus} size="md" />}
      />

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="font-medium">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="font-medium">{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub">1. Corporate Identification & Industry Scope</div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="portal-label">Company / Entity Name *</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Industry Domain *</label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                required
                placeholder="Information Technology"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Company Size</label>
              <select
                value={companySize}
                onChange={(e) => setCompanySize(e.target.value)}
                className="portal-input"
              >
                <option value="STARTUP">Startup (1-20 employees)</option>
                <option value="SMALL">Small (21-100 employees)</option>
                <option value="MEDIUM">Medium (101-500 employees)</option>
                <option value="LARGE">Large (501-5000 employees)</option>
                <option value="ENTERPRISE">Enterprise (5000+ employees)</option>
              </select>
            </div>

            <div>
              <label className="portal-label">Corporate Registration No. (CIN / Reg)</label>
              <input
                type="text"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                placeholder="U72200KL2020PTC012345"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Official Website URL</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://company.com"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Verification Standing</label>
              <input type="text" value={verificationStatus} disabled className="portal-input" />
            </div>
          </div>
        </div>

        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub">2. Contact Coordinates & Head Office</div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="portal-label">Recruiter / Official Email</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="hr@company.com"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Contact Telephone</label>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 471 2345678"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Thiruvananthapuram"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">State / Province</label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="Kerala"
                className="portal-input"
              />
            </div>

            <div>
              <label className="portal-label">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="portal-input"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="portal-label">Head Office Address</label>
              <input
                type="text"
                value={headquartersAddress}
                onChange={(e) => setHeadquartersAddress(e.target.value)}
                placeholder="Technopark Phase 1, Trivandrum"
                className="portal-input"
              />
            </div>
          </div>
        </div>

        <div className="portal-card overflow-hidden">
          <div className="portal-header-sub">3. Organization Overview & Campus Profile</div>

          <div className="p-5">
            <label className="portal-label">Company Description for Students</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide a comprehensive summary of your technology focus, products, and internship environment..."
              className="portal-input"
            />
          </div>
        </div>

        <div className="portal-card p-4 flex justify-end">
          <button type="submit" disabled={saving} className="portal-btn portal-btn-primary px-6 py-2.5">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Update Employer Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
