import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { PaymentResponse, AdminPaymentSummary, RefundResponse, PaymentReceiptResponse } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { ReceiptModal } from '@/components/common/ReceiptModal';
import { Modal } from '@/components/common/Modal';
import { PageHeader, StatCard, EmptyState } from '@/components/common/UiPrimitives';
import {
  CreditCard,
  DollarSign,
  Download,
  RotateCcw,
  AlertCircle,
  FileText,
  Clock,
  Loader2,
} from 'lucide-react';

export const AdminPaymentsPage: React.FC = () => {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [refunds, setRefunds] = useState<RefundResponse[]>([]);
  const [summary, setSummary] = useState<AdminPaymentSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'TRANSACTIONS' | 'REFUNDS'>('TRANSACTIONS');

  const [selectedReceipt, setSelectedReceipt] = useState<PaymentReceiptResponse | null>(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);

  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [selectedRefund, setSelectedRefund] = useState<RefundResponse | null>(null);
  const [refundAction, setRefundAction] = useState<'APPROVE' | 'REJECT'>('APPROVE');
  const [adminNotes, setAdminNotes] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [payRes, refRes, sumRes] = await Promise.all([
        api.getAdminPayments(0, 50),
        api.getAdminRefunds(0, 50).catch(() => []),
        api.getAdminPaymentSummary().catch(() => null),
      ]);
      const payList = payRes.content || payRes || [];
      const refList = refRes.content || refRes || [];
      setPayments(Array.isArray(payList) ? payList : []);
      setRefunds(Array.isArray(refList) ? refList : []);
      setSummary(sumRes);
    } catch (err) {
      console.error('Failed to load admin payment records:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleExportCsv = async () => {
    try {
      await api.exportPaymentCsv();
    } catch (err: any) {
      alert(err.message || 'Failed to export payment CSV.');
    }
  };

  const handleViewReceipt = async (paymentId: number) => {
    try {
      const receipt = await api.getPaymentReceipt(paymentId);
      setSelectedReceipt(receipt);
      setReceiptModalOpen(true);
    } catch (err: any) {
      alert(err.message || 'Failed to retrieve receipt.');
    }
  };

  const handleOpenRefundAction = (refund: RefundResponse, action: 'APPROVE' | 'REJECT') => {
    setSelectedRefund(refund);
    setRefundAction(action);
    setAdminNotes('');
    setActionError(null);
    setActionModalOpen(true);
  };

  const handleSubmitRefundAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRefund) return;

    setSubmittingAction(true);
    setActionError(null);
    try {
      await api.actionAdminRefund(selectedRefund.id, {
        action: refundAction,
        adminNotes: adminNotes.trim() || undefined,
      });
      setActionModalOpen(false);
      fetchAdminData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to process refund decision.');
    } finally {
      setSubmittingAction(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Financial Oversight & Payment Gateway"
        subtitle="Audit candidate enrollment fees, signature verifications, and manage student refund claims"
        icon={CreditCard}
        actions={
          <button type="button" onClick={handleExportCsv} className="portal-btn portal-btn-secondary">
            <Download className="w-4 h-4 text-blue-600" />
            <span>Export Payments CSV</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Platform Volume"
          value={`₹${(summary?.totalVolume ?? summary?.totalRevenue ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
          sublabel="Net gross fees processed"
          icon={DollarSign}
          tone="emerald"
        />
        <StatCard
          label="Successful Payments"
          value={summary?.successCount ?? summary?.successfulTransactions ?? payments.length}
          sublabel="HMAC signature verified"
          icon={CreditCard}
          tone="blue"
        />
        <StatCard
          label="Pending Transactions"
          value={summary?.pendingCount ?? summary?.pendingTransactions ?? 0}
          sublabel="Awaiting checkout completion"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Refund Petitions"
          value={summary?.refundCount ?? summary?.refundedCount ?? refunds.length}
          sublabel="Under review / processed"
          icon={RotateCcw}
          tone="rose"
        />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('TRANSACTIONS')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'TRANSACTIONS'
              ? 'border-blue-600 text-navy-900'
              : 'border-transparent text-slate-500 hover:text-navy-900'
          }`}
        >
          Payment Transactions ({payments.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('REFUNDS')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'REFUNDS'
              ? 'border-blue-600 text-navy-900'
              : 'border-transparent text-slate-500 hover:text-navy-900'
          }`}
        >
          Refund Review Board ({refunds.length})
        </button>
      </div>

      {activeTab === 'TRANSACTIONS' && (
        <div className="portal-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Transaction Ref</th>
                  <th>Student Candidate</th>
                  <th>Hiring Company</th>
                  <th>Internship Title</th>
                  <th>Amount (INR)</th>
                  <th>Razorpay Order ID</th>
                  <th>Status</th>
                  <th className="text-right">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12">
                      <div className="flex flex-col items-center gap-2 text-slate-500">
                        <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                        <span>Loading transaction records...</span>
                      </div>
                    </td>
                  </tr>
                ) : payments.length === 0 ? (
                  <tr>
                    <td colSpan={8}>
                      <EmptyState
                        icon={CreditCard}
                        title="No platform payments recorded"
                        description="Verified student fee payments will appear in this ledger."
                      />
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id}>
                      <td className="font-mono text-xs font-semibold text-navy-900">
                        {p.transactionReference}
                      </td>
                      <td>
                        <div className="font-semibold text-slate-900">{p.studentName}</div>
                        <div className="text-[11px] text-slate-500">{p.studentEmail}</div>
                      </td>
                      <td className="font-medium text-slate-600">{p.companyName}</td>
                      <td className="text-xs text-slate-700">{p.internshipTitle}</td>
                      <td className="font-mono font-bold text-emerald-700 tabular-nums">
                        ₹{p.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="font-mono text-[11px] text-slate-500">
                        {p.gatewayOrderId || p.razorpayOrderId || 'N/A'}
                      </td>
                      <td>
                        <StatusBadge status={p.paymentStatus || p.status || 'INITIATED'} size="sm" />
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => handleViewReceipt(p.id)}
                          className="portal-btn portal-btn-primary py-1 px-2.5 text-xs"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Receipt</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'REFUNDS' && (
        <div className="portal-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Refund Docket</th>
                  <th>Transaction Ref</th>
                  <th>Candidate</th>
                  <th>Company</th>
                  <th>Amount</th>
                  <th>Reason for Claim</th>
                  <th>Requested Date</th>
                  <th>Review Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="text-center py-12">
                      <div className="flex flex-col items-center gap-2 text-slate-500">
                        <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                        <span>Loading refund claims...</span>
                      </div>
                    </td>
                  </tr>
                ) : refunds.length === 0 ? (
                  <tr>
                    <td colSpan={9}>
                      <EmptyState
                        icon={RotateCcw}
                        title="No refund petitions pending"
                        description="Submitted student refund requests will appear here for administrative decision."
                      />
                    </td>
                  </tr>
                ) : (
                  refunds.map((r) => {
                    const refundAmt = r.requestedAmount ?? r.amount;
                    const refundReason = r.refundReason ?? r.reason;
                    const refundStat = r.refundStatus ?? r.status ?? 'REQUESTED';
                    const refundDate = r.createdAt ?? r.requestedAt;
                    const isPending = refundStat === 'REQUESTED' || refundStat === 'PENDING';
                    return (
                    <tr key={r.id}>
                      <td className="font-mono text-xs font-semibold text-rose-600">
                        REF-{String(r.id).padStart(4, '0')}
                      </td>
                      <td className="font-mono text-xs text-navy-900 font-semibold">
                        {r.transactionReference}
                      </td>
                      <td className="font-semibold text-slate-900">{r.studentName}</td>
                      <td className="font-medium text-slate-600">{r.companyName}</td>
                      <td className="font-mono font-bold text-rose-600 tabular-nums">
                        ₹{refundAmt?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="text-xs text-slate-600 max-w-[200px]" title={refundReason}>
                        {refundReason}
                      </td>
                      <td className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {refundDate ? new Date(refundDate).toLocaleDateString() : 'N/A'}
                      </td>
                      <td>
                        <StatusBadge status={refundStat} size="sm" />
                      </td>
                      <td className="text-right space-x-1.5 whitespace-nowrap">
                        {isPending ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenRefundAction(r, 'APPROVE')}
                              className="portal-btn portal-btn-success py-1 px-2.5 text-xs"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenRefundAction(r, 'REJECT')}
                              className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs text-rose-600 hover:bg-rose-50"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400">Decided</span>
                        )}
                      </td>
                    </tr>
                  );})
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ReceiptModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        receipt={selectedReceipt}
      />

      <Modal
        isOpen={actionModalOpen}
        onClose={() => setActionModalOpen(false)}
        title={`Confirm Refund Decision: ${refundAction}`}
        description={`Transaction: ${selectedRefund?.transactionReference}`}
        maxWidth="sm"
      >
        <form onSubmit={handleSubmitRefundAction} className="space-y-4 text-xs">
          {actionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{actionError}</span>
            </div>
          )}

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div>
              <strong>Candidate:</strong> {selectedRefund?.studentName}
            </div>
            <div>
              <strong>Amount to Refund:</strong> ₹{selectedRefund?.requestedAmount ?? selectedRefund?.amount}
            </div>
            <div>
              <strong>Student Justification:</strong> {selectedRefund?.refundReason ?? selectedRefund?.reason}
            </div>
          </div>

          <div>
            <label className="portal-label">Administrative Review Notes / Remarks</label>
            <textarea
              rows={3}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Provide reason for approval/rejection under university placement policies..."
              className="portal-input"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setActionModalOpen(false)}
              className="portal-btn portal-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingAction}
              className={`portal-btn ${refundAction === 'APPROVE' ? 'portal-btn-success' : 'portal-btn-danger'}`}
            >
              {submittingAction ? 'Processing...' : `Confirm ${refundAction}`}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
