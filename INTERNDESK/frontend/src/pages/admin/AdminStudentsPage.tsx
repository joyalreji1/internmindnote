import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { StatusBadge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { PageHeader, EmptyState } from '@/components/common/UiPrimitives';
import { Users, Search, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';

export const AdminStudentsPage: React.FC = () => {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [targetStatus, setTargetStatus] = useState<'ACTIVE' | 'SUSPENDED'>('SUSPENDED');
  const [remarks, setRemarks] = useState('');
  const [updating, setUpdating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchStudents = async (query = '', p = 0) => {
    setLoading(true);
    try {
      const res = await api.getAdminStudents(query || undefined, p, 15);
      const list = res.content || res || [];
      setStudents(Array.isArray(list) ? list : []);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      console.error('Failed to load students:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents(searchTerm, page);
  }, [page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    fetchStudents(searchTerm.trim(), 0);
  };

  const handleOpenStatusModal = (student: any, status: 'ACTIVE' | 'SUSPENDED') => {
    setSelectedStudent(student);
    setTargetStatus(status);
    setRemarks('');
    setErrorMsg(null);
    setStatusModalOpen(true);
  };

  const handleConfirmStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setUpdating(true);
    setErrorMsg(null);

    try {
      await api.updateStudentUserStatus(
        selectedStudent.userId,
        targetStatus,
        remarks.trim() || undefined
      );
      setStatusModalOpen(false);
      fetchStudents(searchTerm, page);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update student status.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Candidate Registry"
        subtitle="Institutional directory of registered student candidates, CGPA records, and account statuses"
        icon={Users}
        badge={`${students.length} Shown`}
      />

      <div className="portal-card p-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5 max-w-2xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by student candidate name, email, or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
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
                <th>Candidate ID</th>
                <th>Full Name</th>
                <th>Email Address</th>
                <th>College / Department</th>
                <th>CGPA</th>
                <th>Grad. Year</th>
                <th>Account Status</th>
                <th className="text-right">Moderation</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      <span>Loading registered student records...</span>
                    </div>
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      icon={Users}
                      title="No student candidate records found"
                      description="Try searching with a different student name, email, or department."
                    />
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id || s.userId}>
                    <td className="font-mono text-xs text-slate-500">
                      STU-{String(s.userId || s.id).padStart(4, '0')}
                    </td>
                    <td className="font-semibold text-navy-900">{s.fullName}</td>
                    <td className="text-slate-600">{s.email}</td>
                    <td className="text-slate-600">
                      {s.collegeName || 'Engineering College'} ({s.department || 'CSE'})
                    </td>
                    <td className="font-bold text-emerald-700 tabular-nums">{s.cgpa || 'N/A'}</td>
                    <td className="tabular-nums">{s.graduationYear || '2026'}</td>
                    <td>
                      <StatusBadge status={s.accountStatus || 'ACTIVE'} size="sm" />
                    </td>
                    <td className="text-right">
                      {s.accountStatus === 'SUSPENDED' ? (
                        <button
                          type="button"
                          onClick={() => handleOpenStatusModal(s, 'ACTIVE')}
                          className="portal-btn portal-btn-success py-1 px-2.5 text-xs"
                        >
                          Activate
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenStatusModal(s, 'SUSPENDED')}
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

        {totalPages > 1 && (
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
            <button
              disabled={page <= 0}
              onClick={() => setPage(page - 1)}
              className="portal-btn portal-btn-secondary py-1.5 px-3 text-xs"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
            <span className="text-slate-600">
              Page <strong className="text-navy-900">{page + 1}</strong> of{' '}
              <strong className="text-navy-900">{totalPages}</strong>
            </span>
            <button
              disabled={page >= totalPages - 1}
              onClick={() => setPage(page + 1)}
              className="portal-btn portal-btn-secondary py-1.5 px-3 text-xs"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {selectedStudent && (
        <Modal
          isOpen={statusModalOpen}
          onClose={() => setStatusModalOpen(false)}
          title={`Update Account Status: ${selectedStudent.fullName}`}
          description={`Target Status: ${targetStatus}`}
          maxWidth="sm"
        >
          <form onSubmit={handleConfirmStatus} className="space-y-4">
            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="portal-label">Official Administrative Remarks</label>
              <textarea
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Reason for account status change..."
                className="portal-input"
              />
            </div>

            <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setStatusModalOpen(false)}
                className="portal-btn portal-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updating}
                className={`portal-btn ${targetStatus === 'ACTIVE' ? 'portal-btn-success' : 'portal-btn-danger'}`}
              >
                {updating ? 'Saving...' : 'Confirm Action'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
