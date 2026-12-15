import React from 'react';
import { Modal } from '@/components/common/Modal';
import { PaymentReceiptResponse } from '@/types';
import { CheckCircle2, Printer, ShieldCheck } from 'lucide-react';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  receipt: PaymentReceiptResponse | null;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ isOpen, onClose, receipt }) => {
  if (!receipt) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Official Payment Receipt" maxWidth="lg">
      <div className="space-y-4 text-xs text-slate-700">
        <div id="printable-receipt" className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm space-y-5">
          <div className="border-b-2 border-navy-900 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                Autonomous University Internship Portal
              </div>
              <h2 className="text-lg font-bold text-navy-900 tracking-tight mt-0.5">
                INTERN DESK
              </h2>
              <div className="text-xs text-slate-500">
                Centralized Internship & Payment Management System
              </div>
            </div>

            <div className="sm:text-right">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full font-bold text-[11px] uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                VERIFIED PAYMENT
              </span>
              <div className="font-mono text-xs text-slate-500 mt-1.5">
                Receipt #{receipt.receiptNumber}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 border border-slate-200 rounded-lg">
            <div>
              <span className="block text-[10px] font-semibold text-slate-500 uppercase">Transaction Ref</span>
              <span className="font-mono font-bold text-navy-900 break-all">{receipt.transactionReference}</span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-slate-500 uppercase">Date & Time</span>
              <span className="font-medium text-slate-800">
                {new Date(receipt.paidAt || receipt.paymentDate || Date.now()).toLocaleString()}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-slate-500 uppercase">Payment Gateway</span>
              <span className="font-medium text-slate-800">{receipt.paymentMethod || 'Razorpay Gateway'}</span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-slate-500 uppercase">Status</span>
              <span className="font-bold text-emerald-700">{receipt.paymentStatus || 'SUCCESS'}</span>
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="portal-table">
              <tbody>
                <tr>
                  <td className="w-1/4 font-semibold bg-slate-50 text-slate-600">Student Candidate</td>
                  <td className="w-1/4 font-medium text-slate-900">{receipt.studentName}</td>
                  <td className="w-1/4 font-semibold bg-slate-50 text-slate-600">Student Email</td>
                  <td className="w-1/4 text-slate-700">{receipt.studentEmail}</td>
                </tr>
                <tr>
                  <td className="font-semibold bg-slate-50 text-slate-600">Hiring Organization</td>
                  <td className="font-semibold text-navy-900">{receipt.companyName}</td>
                  <td className="font-semibold bg-slate-50 text-slate-600">Internship Program</td>
                  <td className="font-semibold text-slate-900">{receipt.internshipTitle}</td>
                </tr>
                <tr>
                  <td className="font-semibold bg-slate-50 text-slate-600">Application Docket</td>
                  <td className="font-mono text-slate-800">
                    {receipt.applicationId ? `APP-${String(receipt.applicationId).padStart(4, '0')}` : receipt.transactionReference}
                  </td>
                  <td className="font-semibold bg-slate-50 text-slate-600">Gateway Order ID</td>
                  <td className="font-mono text-[11px] text-slate-700">{receipt.gatewayOrderId || receipt.razorpayOrderId || 'N/A'}</td>
                </tr>
                <tr>
                  <td className="font-semibold bg-slate-50 text-slate-600">Gateway Payment ID</td>
                  <td className="font-mono text-[11px] text-slate-700">{receipt.gatewayPaymentId || receipt.razorpayPaymentId || 'N/A'}</td>
                  <td className="font-semibold bg-slate-50 text-slate-600">Enrollment Status</td>
                  <td className="font-bold text-emerald-700">CONFIRMED / ENROLLED</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="bg-navy-900 text-white px-4 py-2 font-semibold uppercase text-[11px] tracking-wider">
              Payment Breakdown
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2.5 px-4 text-left font-semibold">Fee Description</th>
                  <th className="py-2.5 px-4 text-right font-semibold">Amount (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5 px-4 text-slate-700">Internship Participation & Enrollment Fee</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    ₹{receipt.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-slate-500">Platform Processing & Verification Surcharge</td>
                  <td className="py-2.5 px-4 text-right font-mono text-emerald-700">₹0.00 (Waived)</td>
                </tr>
                <tr className="bg-slate-50 font-bold text-sm text-emerald-700">
                  <td className="py-3 px-4 uppercase tracking-wide">Total Amount Paid</td>
                  <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">
                    ₹{receipt.amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[11px] text-slate-500">
            <div>
              <div className="font-bold text-navy-900">{receipt.institutionName || 'Intern Desk Placement Cell'}</div>
              <div>Digitally Generated & Verified Computer Receipt</div>
              <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                Stamp: {receipt.verifiedStamp || 'SHA256:VERIFIED'}
              </div>
            </div>

            <div className="sm:text-right sm:border-l sm:border-slate-200 sm:pl-4">
              <div className="font-bold text-emerald-700 flex items-center gap-1 sm:justify-end">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Authorized Financial Seal</span>
              </div>
              <div className="text-[10px] text-slate-400">No physical signature required</div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
          <button type="button" onClick={onClose} className="portal-btn portal-btn-secondary">
            Close
          </button>
          <button type="button" onClick={handlePrint} className="portal-btn portal-btn-primary">
            <Printer className="w-4 h-4" />
            <span>Print Receipt</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
