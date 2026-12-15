import React from 'react';
import { LucideIcon, Loader2 } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  badge?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  icon: Icon,
  badge,
  actions,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="flex items-start sm:items-center gap-3.5">
        {Icon && (
          <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
        )}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-navy-900 tracking-tight">
              {title}
            </h1>
            {badge && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
};

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  tone?: 'navy' | 'blue' | 'emerald' | 'amber' | 'rose' | 'indigo';
}

const TONE_CLASSES: Record<NonNullable<StatCardProps['tone']>, { iconBg: string; value: string }> = {
  navy: { iconBg: 'bg-slate-100 text-navy-900 border-slate-200', value: 'text-navy-900' },
  blue: { iconBg: 'bg-blue-50 text-blue-600 border-blue-100', value: 'text-blue-700' },
  emerald: { iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100', value: 'text-emerald-700' },
  amber: { iconBg: 'bg-amber-50 text-amber-600 border-amber-100', value: 'text-amber-700' },
  rose: { iconBg: 'bg-rose-50 text-rose-600 border-rose-100', value: 'text-rose-700' },
  indigo: { iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-100', value: 'text-indigo-700' },
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'blue',
}) => {
  const styles = TONE_CLASSES[tone];
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-card hover:shadow-card-hover hover:border-slate-300 transition-all duration-150">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
            {label}
          </p>
          <p className={`text-2xl font-bold mt-1.5 tabular-nums tracking-tight ${styles.value}`}>
            {value}
          </p>
          {sublabel && <p className="text-xs text-slate-500 mt-1 truncate">{sublabel}</p>}
        </div>
        <div className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${styles.iconBg}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};

interface LoadingStateProps {
  message?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ message = 'Loading workspace data...' }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-10 shadow-card flex flex-col items-center justify-center gap-3 min-h-[260px]">
      <div className="w-10 h-10 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center">
        <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
      </div>
      <p className="text-sm font-medium text-slate-600">{message}</p>
    </div>
  );
};

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  action,
}) => {
  return (
    <div className="py-10 px-4 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center mb-3">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      {description && <p className="text-xs text-slate-500 mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
