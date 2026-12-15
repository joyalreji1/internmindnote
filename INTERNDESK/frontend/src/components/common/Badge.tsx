import React from 'react';

interface BadgeProps {
  status: string;
  size?: 'sm' | 'md';
  className?: string;
}

export const StatusBadge: React.FC<BadgeProps> = ({ status, size = 'sm', className = '' }) => {
  const sizeClasses = size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs';

  let colorClasses = 'bg-slate-100 text-slate-700 border-slate-200';
  let dotColor = 'bg-slate-400';

  switch (status?.toUpperCase()) {
    case 'APPLIED':
    case 'INITIATED':
      colorClasses = 'bg-blue-50 text-blue-700 border-blue-200';
      dotColor = 'bg-blue-500';
      break;
    case 'UNDER_REVIEW':
    case 'PENDING':
    case 'PENDING_VERIFICATION':
    case 'PAYMENT_PENDING':
    case 'REFUND_PENDING':
    case 'DRAFT':
      colorClasses = 'bg-amber-50 text-amber-800 border-amber-200';
      dotColor = 'bg-amber-500';
      break;
    case 'SHORTLISTED':
      colorClasses = 'bg-sky-50 text-sky-700 border-sky-200';
      dotColor = 'bg-sky-500';
      break;
    case 'INTERVIEW':
      colorClasses = 'bg-indigo-50 text-indigo-700 border-indigo-200';
      dotColor = 'bg-indigo-500';
      break;
    case 'SELECTED':
    case 'ENROLLED':
    case 'VERIFIED':
    case 'ACTIVE':
    case 'SUCCESS':
    case 'PAID':
    case 'APPROVED':
    case 'PROCESSED':
    case 'ELIGIBLE':
    case 'FREE':
      colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      dotColor = 'bg-emerald-500';
      break;
    case 'REJECTED':
    case 'SUSPENDED':
    case 'CANCELLED':
    case 'FAILED':
    case 'NOT_ELIGIBLE':
      colorClasses = 'bg-rose-50 text-rose-700 border-rose-200';
      dotColor = 'bg-rose-500';
      break;
    case 'WITHDRAWN':
    case 'CLOSED':
    case 'INACTIVE':
    case 'NOT_APPLICABLE':
      colorClasses = 'bg-slate-100 text-slate-600 border-slate-200';
      dotColor = 'bg-slate-400';
      break;
    case 'REFUNDED':
      colorClasses = 'bg-violet-50 text-violet-700 border-violet-200';
      dotColor = 'bg-violet-500';
      break;
    case 'REMOTE':
      colorClasses = 'bg-blue-50 text-blue-700 border-blue-200';
      dotColor = 'bg-blue-500';
      break;
    case 'HYBRID':
      colorClasses = 'bg-indigo-50 text-indigo-700 border-indigo-200';
      dotColor = 'bg-indigo-500';
      break;
    case 'ONSITE':
      colorClasses = 'bg-slate-100 text-slate-700 border-slate-200';
      dotColor = 'bg-slate-500';
      break;
    default:
      colorClasses = 'bg-slate-100 text-slate-700 border-slate-200';
      dotColor = 'bg-slate-400';
  }

  const label = status ? status.replace(/_/g, ' ') : '';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold border rounded-full whitespace-nowrap tracking-wide capitalize ${sizeClasses} ${colorClasses} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />
      <span>{label.toLowerCase()}</span>
    </span>
  );
};
