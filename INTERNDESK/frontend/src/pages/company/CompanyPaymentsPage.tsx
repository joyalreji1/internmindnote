import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { PaymentResponse, CompanyPaymentMetrics, PaymentReceiptResponse } from '@/types';
import { StatusBadge } from '@/components/common/Badge';
import { ReceiptModal } from '@/components/common/ReceiptModal';
import { PageHeader, StatCard, EmptyState } from '@/components/common/UiPrimitives';
import {
  CreditCard,
  Users,
  Clock,
  RotateCcw,
  FileText,
  DollarSign,
  Loader2,
} from 'lucide-react';

export const CompanyPaymentsPage: React.FC = () => {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [metrics, setMetrics] = useState<CompanyPaymentMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentReceiptResponse | null>(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);

  const fetchPaymentData = async () => {
    setLoading(true);
    try {
      const [historyRes, metricsRes] = await Promise.all([
        api.getCompanyPayments(0, 50),
        api.getCompanyPaymentMetrics().catch(() => null),
      ]);
      const list = historyRes.content || historyRes || [];
      setPayments(Array.isArray(list) ? list : []);
      setMetrics(metricsRes);
    } catch (err) {
      console.error('Failed to load company payment records:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPaymentData();
  }, []);

  const handleViewReceipt = async (paymentId: number) => {
    try {
      const receipt = await api.getPaymentReceipt(paymentId);
      setSelectedReceipt(receipt);
      setReceiptModalOpen(true);
    } catch (err: any) {
      alert(err.message || 'Payment receipt not found.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Candidate Fee Remittances & Enrollment Payments"
        subtitle="Audit candidate enrollment fees collected via Razorpay for paid internship positions"
        icon={CreditCard}
        badge={`${metrics?.enrolledStudentsCount ?? metrics?.totalEnrolledCandidates ?? payments.length} Settled`}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Collected Fees"
          value={`₹${metrics?.totalCollectedFees?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}`}
          sublabel="Net fee volume received"
          icon={DollarSign}
          tone="emerald"
        />
        <StatCard
          label="Enrolled Candidates"
          value={metrics?.enrolledStudentsCount ?? metrics?.totalEnrolledCandidates ?? 0}
          sublabel="Fee verified & seat confirmed"
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="Pending Payments"
          value={metrics?.pendingPaymentCount || 0}
          sublabel="Selected awaiting payment"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Refund Claims"
          value={metrics?.refundCount || 0}
          sublabel="Processed / under review"
          icon={RotateCcw}
          tone="rose"
        />
      </div>

      <div className="portal-card overflow-hidden">
        <div className="portal-header-sub">Candidate Remittance Ledger</div>
        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Transaction Ref</th>
                <th>Candidate Name</th>
                <th>Candidate Email</th>
                <th>Internship Title</th>
                <th>Amount Paid</th>
                <th>Date Settled</th>
                <th>Gateway Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      <span>Loading candidate transactions...</span>
                    </div>
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      icon={CreditCard}
                      title="No fee payments recorded yet"
                      description="Candidate payment settlements for paid internships will appear here."
                    />
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono text-xs font-semibold text-navy-900">
                      {p.transactionReference}
                    </td>
                    <td className="font-semibold text-slate-900">{p.studentName}</td>
                    <td className="text-xs text-slate-500">{p.studentEmail}</td>
                    <td className="text-xs text-slate-700">{p.internshipTitle}</td>
                    <td className="font-mono font-bold text-emerald-700 tabular-nums">
                      ₹{p.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="text-xs text-slate-500 tabular-nums">
                      {p.paidAt ? new Date(p.paidAt).toLocaleDateString() : 'N/A'}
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

      <ReceiptModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        receipt={selectedReceipt}
      />
    </div>
  );
};
