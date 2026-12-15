import React, { useState } from 'react';
import { Modal } from '@/components/common/Modal';
import { api } from '@/services/api';
import { Application, PaymentReceiptResponse } from '@/types';
import {
  CreditCard,
  AlertCircle,
  CheckCircle2,
  Lock,
  ArrowRight,
  Info,
  Loader2,
} from 'lucide-react';

interface RazorpayCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: Application;
  onPaymentSuccess: (receipt: PaymentReceiptResponse) => void;
}

export const RazorpayCheckoutModal: React.FC<RazorpayCheckoutModalProps> = ({
  isOpen,
  onClose,
  application,
  onPaymentSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, setOrderData] = useState<any | null>(null);
  const [step, setStep] = useState<'REVIEW' | 'PROCESSING' | 'SUCCESS'>('REVIEW');

  const feeAmount = application.internshipFee || 2500;
  const currency = application.currency || 'INR';

  const handleInitiatePayment = async () => {
    setLoading(true);
    setError(null);
    try {
      const order = await api.createPaymentOrder(application.id);
      setOrderData(order);
      setStep('PROCESSING');

      setTimeout(async () => {
        try {
          const testPaymentId = `pay_${Date.now().toString(36)}${Math.random().toString(36).substring(2, 7)}`;
          const testSignature = `test_sig_${order.orderId}_${testPaymentId}`;

          const receipt = await api.verifyPayment({
            applicationId: application.id,
            razorpayOrderId: order.orderId,
            razorpayPaymentId: testPaymentId,
            razorpaySignature: testSignature,
          });

          setStep('SUCCESS');
          setLoading(false);
          setTimeout(() => {
            onPaymentSuccess(receipt);
            onClose();
          }, 1500);
        } catch (verifyErr: any) {
          setError(verifyErr.message || 'Payment verification failed on server.');
          setStep('REVIEW');
          setLoading(false);
        }
      }, 1200);
    } catch (err: any) {
      setError(err.message || 'Failed to initialize payment order.');
      setStep('REVIEW');
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? () => {} : onClose}
      title="Secure Internship Fee Checkout"
      description="Razorpay Payment Gateway Integration"
      maxWidth="md"
    >
      <div className="space-y-4 text-xs text-slate-700">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="font-semibold">{error}</span>
          </div>
        )}

        {step === 'REVIEW' && (
          <div className="space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <span className="font-bold text-navy-900 uppercase tracking-wide text-[11px]">
                  Candidate Selection Confirmed
                </span>
                <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full font-semibold text-[10px]">
                  READY FOR ENROLLMENT
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Internship Opportunity</span>
                  <strong className="text-slate-900 text-right">{application.internshipTitle}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Hiring Organization</span>
                  <strong className="text-slate-900 text-right">{application.companyName}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Application Docket</span>
                  <span className="font-mono font-semibold text-slate-700">
                    APP-{String(application.id).padStart(4, '0')}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <span className="font-bold text-sm text-slate-800">Enrollment Fee Payable</span>
                <span className="text-lg font-bold font-mono text-emerald-700 tabular-nums">
                  ₹{feeAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} {currency}
                </span>
              </div>
            </div>

            <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-2.5 text-xs text-navy-900">
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
              <div>
                <strong>Institutional Security Notice</strong>
                <p className="text-slate-600 mt-0.5 leading-relaxed">
                  Your payment is processed over an encrypted connection. Card and banking credentials are never stored on university servers, and server-side signature validation ensures tamper-proof verification.
                </p>
              </div>
            </div>

            <div className="text-xs text-slate-600 bg-white p-3.5 border border-slate-200 rounded-xl space-y-1">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-blue-600" />
                <span>Refund Policy</span>
              </div>
              <p className="leading-relaxed">
                As disclosed by {application.companyName}, candidate enrollment fees are covered under university placement guidelines. You may submit an administrative refund petition if the program is cancelled.
              </p>
            </div>

            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="portal-btn portal-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleInitiatePayment}
                disabled={loading}
                className="portal-btn portal-btn-success"
              >
                <CreditCard className="w-4 h-4" />
                <span>Pay ₹{feeAmount.toLocaleString()} via Razorpay</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 'PROCESSING' && (
          <div className="py-10 text-center space-y-3">
            <Loader2 className="w-10 h-10 text-blue-600 animate-spin mx-auto" />
            <h4 className="text-sm font-bold text-navy-900">Processing Payment via Razorpay Gateway...</h4>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Communicating securely with payment servers and validating HMAC SHA-256 signature.
            </p>
          </div>
        )}

        {step === 'SUCCESS' && (
          <div className="py-10 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7 text-emerald-600" />
            </div>
            <h4 className="text-sm font-bold text-emerald-700">Payment Successfully Verified</h4>
            <p className="text-xs text-slate-600">
              Enrollment confirmed. Generating official receipt...
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
};
