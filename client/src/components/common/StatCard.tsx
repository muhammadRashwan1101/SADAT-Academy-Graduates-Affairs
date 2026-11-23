import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'slate';
  badge?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'primary',
  badge,
}) => {
  const variantStyles = {
    primary: 'border-slate-200 bg-white text-sadat-navy',
    success: 'border-green-100 bg-white text-green-900',
    warning: 'border-amber-100 bg-white text-amber-900',
    danger: 'border-rose-100 bg-white text-rose-900',
    slate: 'border-slate-200 bg-white text-slate-800',
  };

  const iconBgStyles = {
    primary: 'bg-sadat-navy/10 text-sadat-navy',
    success: 'bg-green-100 text-green-700',
    warning: 'bg-amber-100 text-amber-700',
    danger: 'bg-rose-100 text-rose-700',
    slate: 'bg-slate-100 text-slate-600',
  };

  return (
    <div
      className={`rounded-xl border p-5 shadow-sm transition-all hover:shadow-md ${variantStyles[variant]}`}
    >
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-xs md:text-sm font-medium text-slate-500">{title}</p>
          <p className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">{value}</p>
        </div>
        <div className={`p-3 rounded-xl ${iconBgStyles[variant]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      {(subtitle || badge) && (
        <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
          {subtitle && <span className="text-slate-500">{subtitle}</span>}
          {badge && (
            <span className="font-semibold text-sadat-blue bg-slate-100 px-2 py-0.5 rounded">
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

