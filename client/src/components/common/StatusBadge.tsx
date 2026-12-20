import React from 'react';
import { useLanguage } from '../../context/LanguageContext';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md' | 'lg';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const { language } = useLanguage();
  const getStatusConfig = (s: string) => {
    switch (s.toLowerCase()) {
      case 'approved':
      case 'valid':
      case 'completed':
      case 'verified':
      case 'issued':
        return {
          label: 'معتمد / ناجز',
          labelEn: 'Approved / Valid',
          bg: 'bg-green-50 text-green-800 border-green-200',
          dot: 'bg-green-600',
        };
      case 'in_progress':
      case 'in_review':
      case 'under_review':
      case 'escalated':
        return {
          label: 'قيد المراجعة الإدارية',
          labelEn: 'Under Review',
          bg: 'bg-blue-50 text-blue-800 border-blue-200',
          dot: 'bg-blue-600',
        };
      case 'action_required':
      case 'pending_payment':
        return {
          label: 'مطلوب إجراء / سداد',
          labelEn: 'Action Required',
          bg: 'bg-amber-50 text-amber-800 border-amber-200',
          dot: 'bg-amber-600 animate-pulse',
        };
      case 'rejected':
      case 'revoked':
      case 'failed':
      case 'not_found':
        return {
          label: 'مرفوض / ملغى',
          labelEn: 'Rejected / Revoked',
          bg: 'bg-rose-50 text-rose-800 border-rose-200',
          dot: 'bg-rose-600',
        };
      case 'superseded':
        return {
          label: 'مستبدل بنسخة أحدث',
          labelEn: 'Superseded',
          bg: 'bg-purple-50 text-purple-800 border-purple-200',
          dot: 'bg-purple-600',
        };
      case 'pending':
      case 'submitted':
      default:
        return {
          label: 'قيد الانتظار',
          labelEn: 'Pending',
          bg: 'bg-slate-100 text-slate-700 border-slate-200',
          dot: 'bg-slate-500',
        };
    }
  };

  const config = getStatusConfig(status);

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs md:text-sm px-2.5 py-1',
    lg: 'text-sm md:text-base px-3.5 py-1.5',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium border ${config.bg} ${sizeClasses[size]}`}
    >
      <span className={`w-2 h-2 rounded-full ${config.dot}`} />
      <span>{language === 'en' ? config.labelEn : config.label}</span>
    </span>
  );
};

