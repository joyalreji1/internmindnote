import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { PaymentResponse, PaymentReceiptResponse } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { ReceiptModal } from '@/components/common/ReceiptModal';
import { Modal } from '@/components/common/Modal';
import { PageHeader, EmptyState } from '@/components/common/UiPrimitives';
import {
  CreditCard,
  FileText,
  ShieldCheck,
  AlertCircle,
  RotateCcw,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

export const StudentPaymentsPage: React.FC = () => {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentReceiptResponse | null>(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);

  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentResponse | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [refundSuccess, setRefundSuccess] = useState(false);
  const [refundError, setRefundError] = useState<string | null>(null);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await api.getStudentPayments(0, 50);
      const list = res.content || res || [];
      setPayments(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load student payments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const handleViewReceipt = async (paymentId: number) => {
    try {
      const receipt = await api.getPaymentReceipt(paymentId);
      setSelectedReceipt(receipt);
      setReceiptModalOpen(true);
    } catch (err: any) {
      alert(err.message || 'Failed to fetch payment receipt.');
    }
  };

  const handleOpenRefundModal = (payment: PaymentResponse) => {
    setSelectedPayment(payment);
    setRefundReason('');
    setRefundError(null);
    setRefundSuccess(false);
    setRefundModalOpen(true);
  };

  const handleSubmitRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayment) return;
    if (!refundReason.trim()) {
      setRefundError('Please specify the justification or reason for refund.');
      return;
    }

    setRefundSubmitting(true);
    setRefundError(null);
    try {
      await api.requestRefund({
        paymentId: selectedPayment.id,
        refundReason: refundReason.trim(),
      });
      setRefundSuccess(true);
      setTimeout(() => {
        setRefundModalOpen(false);
        fetchPayments();
      }, 1500);
    } catch (err: any) {
      setRefundError(err.message || 'Failed to submit refund request.');
    } finally {
      setRefundSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Payment Records & Receipts"
        subtitle="Audit history of verified internship participation fees and downloadable official receipts"
        icon={CreditCard}
        badge={`${payments.length} Transactions`}
      />

      <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl shadow-card flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 space-y-0.5">
          <span className="font-bold text-emerald-900">Institutional Guarantee & Verification</span>
          <p className="leading-relaxed">
            All fees paid through Intern Desk are verified using SHA-256 digital signatures with Razorpay Gateway. Official receipts serve as valid proof of enrollment for academic credit.
          </p>
        </div>
      </div>

      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub">Payment Ledger</div>
        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Transaction Ref</th>
                <th>Internship Opportunity</th>
                <th>Company</th>
                <th>Fee Amount</th>
                <th>Payment Date</th>
                <th>Gateway Status</th>
                <th className="text-right">Receipt & Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      <span>Loading payment records...</span>
                    </div>
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      icon={CreditCard}
                      title="No payment transactions recorded"
                      description="Enrollment fees paid for selected paid internships will appear here."
                    />
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono text-xs font-semibold text-navy-900">
                      {p.transactionReference}
                    </td>
                    <td className="font-semibold text-slate-900">{p.internshipTitle}</td>
                    <td className="font-medium text-slate-600">{p.companyName}</td>
                    <td className="font-mono font-bold text-emerald-700 tabular-nums">
                      ₹{p.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })} {p.currency}
                    </td>
                    <td className="text-xs text-slate-500 tabular-nums">
                      {p.paidAt ? new Date(p.paidAt).toLocaleDateString() : 'N/A'}
                    </td>
                      <td>
                        <StatusBadge status={p.paymentStatus || p.status || 'INITIATED'} size="sm" />
                      </td>
                      <td className="text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleViewReceipt(p.id)}
                          className="portal-btn portal-btn-primary py-1 px-2.5 text-xs"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>View Receipt</span>
                        </button>

                        {(p.paymentStatus || p.status) === 'SUCCESS' && !p.refundStatus && (
                        <button
                          type="button"
                          onClick={() => handleOpenRefundModal(p)}
                          className="portal-btn portal-btn-secondary py-1 px-2.5 text-xs text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                          title="Request Refund"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Request Refund</span>
                        </button>
                      )}

                      {p.refundStatus && (
                        <span className="text-[11px] font-mono text-amber-700 font-semibold">
                          Refund: {p.refundStatus}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ReceiptModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        receipt={selectedReceipt}
      />

      <Modal
        isOpen={refundModalOpen}
        onClose={() => setRefundModalOpen(false)}
        title="Request Fee Refund"
        description="Submit refund petition for administrative review"
        maxWidth="md"
      >
        {refundSuccess ? (
          <div className="py-8 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            </div>
            <h4 className="text-sm font-bold text-emerald-700">Refund Petition Submitted</h4>
            <p className="text-xs text-slate-600">
              Your refund request has been logged and sent to administrators for verification.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmitRefund} className="space-y-4 text-xs">
            {refundError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{refundError}</span>
              </div>
            )}

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
              <div>
                <strong>Internship:</strong> {selectedPayment?.internshipTitle}
              </div>
              <div>
                <strong>Company:</strong> {selectedPayment?.companyName}
              </div>
              <div>
                <strong>Amount:</strong> ₹{selectedPayment?.amount}
              </div>
            </div>

            <div>
              <label className="portal-label">
                Reason for Refund Request <span className="text-rose-600">*</span>
              </label>
              <textarea
                rows={3}
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Explain why you are requesting a refund..."
                required
                className="portal-input"
              />
            </div>

            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setRefundModalOpen(false)}
                className="portal-btn portal-btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={refundSubmitting} className="portal-btn portal-btn-danger">
                {refundSubmitting ? 'Submitting...' : 'Submit Refund Petition'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
