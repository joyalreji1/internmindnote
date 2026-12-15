import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { ResumeFile } from '@/types';
import { PageHeader, EmptyState } from '@/components/common/UiPrimitives';
import {
  FileText,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Download,
  Trash2,
  Star,
} from 'lucide-react';

export const StudentResumePage: React.FC = () => {
  const [resumes, setResumes] = useState<ResumeFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchResumes = async () => {
    try {
      const data = await api.getResumes();
      setResumes(data || []);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load resumes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setErrorMsg('Invalid file format. Only PDF format resumes (.pdf) are permitted.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('File size exceeds the 5MB maximum limit.');
      return;
    }

    setUploading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await api.uploadResume(file);
      setSuccessMsg('PDF Resume document uploaded and registered successfully.');
      fetchResumes();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to upload resume file.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSetPrimary = async (id: number) => {
    try {
      await api.setPrimaryResume(id);
      setSuccessMsg('Primary resume designation updated.');
      fetchResumes();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to set primary resume.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you wish to delete this resume document?')) return;
    try {
      await api.deleteResume(id);
      setSuccessMsg('Resume document removed successfully.');
      fetchResumes();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete resume.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Resume Documents Manager"
        subtitle="Upload and manage verified PDF resumes attached to your internship applications"
        icon={FileText}
        badge={`${resumes.length} Stored`}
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

      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub">Upload New PDF Resume</div>
        <div className="p-5">
          <div className="border-2 border-dashed border-slate-300 hover:border-blue-400 bg-slate-50/70 rounded-xl p-8 text-center space-y-3 transition-colors">
            <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <div className="text-sm font-semibold text-navy-900">
              Select a PDF document from your computer (Max 5 MB)
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Ensure your resume contains updated academic qualifications, semester GPA, projects, and contact details.
            </p>
            <div className="pt-1">
              <label className="portal-btn portal-btn-primary cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{uploading ? 'Uploading File...' : 'Choose PDF File'}</span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub">Registered Resume Documents ({resumes.length})</div>

        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Document Name</th>
                <th>File Size</th>
                <th>Upload Date</th>
                <th>Primary Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-10">
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      <span>Loading registered documents...</span>
                    </div>
                  </td>
                </tr>
              ) : resumes.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState
                      icon={FileText}
                      title="No resume files uploaded yet"
                      description="Upload a PDF resume above to attach it when applying for internships."
                    />
                  </td>
                </tr>
              ) : (
                resumes.map((r) => (
                  <tr key={r.id}>
                    <td className="font-semibold text-navy-900">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>{r.originalFilename}</span>
                      </div>
                    </td>
                    <td className="text-xs text-slate-600 tabular-nums">
                      {r.fileSize ? `${(r.fileSize / 1024).toFixed(1)} KB` : 'PDF'}
                    </td>
                    <td className="text-xs text-slate-500 tabular-nums">
                      {r.uploadedAt ? new Date(r.uploadedAt).toLocaleDateString() : 'Active'}
                    </td>
                    <td>
                      {r.isPrimary ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold rounded-full">
                          <Star className="w-3 h-3" />
                          Primary Resume
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Secondary</span>
                      )}
                    </td>
                    <td className="text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => api.downloadResume(r.id, r.originalFilename)}
                        className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                      {!r.isPrimary && (
                        <button
                          type="button"
                          onClick={() => handleSetPrimary(r.id)}
                          className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs text-blue-600 hover:bg-blue-50"
                        >
                          Set Primary
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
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
