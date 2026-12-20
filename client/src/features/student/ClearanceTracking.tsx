import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useLanguage } from '../../context/LanguageContext';
import { Modal } from '../../components/common/Modal';
import { SadatLoader } from '../../components/common/SadatLoader';
import {
  FileCheck2,
  Building,
  CreditCard,
  BookOpen,
  ShieldAlert,
  AlertCircle,
  CheckCircle2,
  Clock,
  History,
  FileText,
  Upload,
} from 'lucide-react';

export const ClearanceTracking: React.FC = () => {
  const { t } = useLanguage();
  const [clearance, setClearance] = useState<any>(null);
  const [graduate, setGraduate] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAuditStage, setSelectedAuditStage] = useState<any>(null);

  const fetchClearance = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/clearance/my');
      if (res.data.success) {
        setClearance(res.data.data.clearance);
        setGraduate(res.data.data.graduate);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClearance();
  }, []);

  const getDepartmentIcon = (dept: string) => {
    switch (dept) {
      case 'student_affairs':
        return <Building className="w-6 h-6 text-sadat-blue" />;
      case 'finance':
        return <CreditCard className="w-6 h-6 text-emerald-600" />;
      case 'library':
        return <BookOpen className="w-6 h-6 text-amber-600" />;
      case 'military_education':
        return <ShieldAlert className="w-6 h-6 text-rose-600" />;
      default:
        return <FileCheck2 className="w-6 h-6 text-slate-600" />;
    }
  };

  if (isLoading) {
    return <SadatLoader message={t('clr_loading', 'جاري فحص مصفوفة إخلاء الطرف...', 'Loading clearance matrix...')} />;
  }

  const isCompleted = clearance?.overallStatus === 'completed';
  const approvedCount = clearance?.stages?.filter((s: any) => s.status === 'approved').length || 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            {t('clr_title', 'مصفوفة متابعة إخلاء الطرف الإلزامي', 'Mandatory Clearance Tracking Matrix')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t('clr_sub', 'متابعة حية لاعتمادات الأقسام الأربعة الإلزامية لاستحقاق شهادة التخرج الرسمية', 'Live tracking of the 4 mandatory department approvals required for graduation certificate eligibility')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge status={clearance?.overallStatus || 'pending'} size="lg" />
        </div>
      </div>

      {/* Progress Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500">{t('clr_prog_lbl', 'حالة إنجاز مراحل إخلاء الطرف', 'Clearance Completion Progress')}</span>
            <div className="text-xl font-bold text-slate-800">
              {t('clr_prog_cnt', `تم اعتماد ${approvedCount} من أصل 4 جهات إلزامية`, `${approvedCount} of 4 mandatory departments approved`)}
            </div>
          </div>
          {isCompleted ? (
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 text-green-800 rounded-xl border border-green-200 font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <span>{t('clr_done_msg', 'تهانينا! اكتمل إخلاء الطرف بالكامل، وأنت الآن مؤهل لطلب الشهادة.', 'Congratulations! Clearance is complete and you are eligible to request certificates.')}</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-800 rounded-xl border border-amber-200 font-bold text-xs">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <span>{t('clr_rem_msg', `يتبقى ${4 - approvedCount} جهات لاستكمال إخلاء الطرف وإتاحة إصدار الشهادات.`, `${4 - approvedCount} department(s) remaining to complete clearance.`)}</span>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              isCompleted ? 'bg-green-600' : 'bg-sadat-blue'
            }`}
            style={{ width: `${(approvedCount / 4) * 100}%` }}
          />
        </div>
      </div>

      {/* The 4 Departments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {clearance?.stages?.map((stage: any) => (
          <div
            key={stage.department}
            className={`rounded-2xl border bg-white p-6 shadow-sm transition-all flex flex-col justify-between ${
              stage.status === 'approved'
                ? 'border-green-200 ring-1 ring-green-100'
                : stage.status === 'action_required'
                ? 'border-amber-300 ring-2 ring-amber-100'
                : stage.status === 'rejected'
                ? 'border-rose-200 ring-1 ring-rose-100'
                : 'border-slate-200'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    {getDepartmentIcon(stage.department)}
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-sadat-navy">
                      {stage.departmentNameAr}
                    </h3>
                    <p className="text-xs text-slate-400 font-sans">{stage.departmentNameEn}</p>
                  </div>
                </div>
                <StatusBadge status={stage.status} />
              </div>

              {/* Status details & Review Comments */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 text-xs space-y-2 mb-4">
                <div className="flex items-center justify-between text-slate-500">
                  <span>المراجع المعتمد:</span>
                  <span className="font-semibold text-slate-700">
                    {stage.reviewedByName || 'قيد التعيين لدى القسم'}
                  </span>
                </div>
                {stage.reviewedAt && (
                  <div className="flex items-center justify-between text-slate-500">
                    <span>تاريخ المراجعة:</span>
                    <span className="font-semibold text-slate-700">
                      {new Date(stage.reviewedAt).toLocaleDateString('ar-EG', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200">
                  <span className="font-bold text-slate-700 block mb-1">الملاحظات والتعليمات:</span>
                  <p className="text-slate-600 leading-relaxed font-medium">
                    {stage.comments || 'لا توجد ملاحظات مسجلة حتى الآن.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
              <button
                type="button"
                onClick={() => setSelectedAuditStage(stage)}
                className="text-sadat-blue hover:underline font-bold flex items-center gap-1.5"
              >
                <History className="w-3.5 h-3.5" />
                <span>سجل القرارات والتدقيق ({stage.auditTrail?.length || 1})</span>
              </button>

              {stage.status === 'action_required' && (
                <Link
                  to="/student/documents"
                  className="px-3 py-1.5 bg-amber-600 text-white font-bold rounded-lg hover:bg-amber-700 transition-colors flex items-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>رفع مستند مؤيد</span>
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Eligible Certificate Callout */}
      {isCompleted && (
        <div className="p-6 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-green-600 text-white flex items-center justify-center shrink-0">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-green-950 text-base">
                أنت الآن مؤهل رسمياً لطلب استخراج شهادات التخرج وبيان الدرجات
              </h4>
              <p className="text-xs text-green-800 mt-0.5">
                تم اعتماد إخلاء الطرف من جميع الجهات بنجاح. يمكنك الآن تقديم طلب استخراج أي نوع من الشهادات.
              </p>
            </div>
          </div>
          <Link
            to="/student/request-certificate"
            className="px-5 py-2.5 bg-green-700 text-white font-bold text-sm rounded-xl hover:bg-green-800 transition-colors shrink-0 shadow-sm"
          >
            طلب شهادة الآن
          </Link>
        </div>
      )}

      {/* Audit Trail Modal */}
      {selectedAuditStage && (
        <Modal
          isOpen={!!selectedAuditStage}
          onClose={() => setSelectedAuditStage(null)}
          title={`سجل تدقيق إخلاء الطرف: ${selectedAuditStage.departmentNameAr}`}
          description="التاريخ الزمني لجميع الإجراءات والتحديثات التي طرأت على هذا القسم"
        >
          <div className="space-y-4">
            {selectedAuditStage.auditTrail?.map((entry: any, index: number) => (
              <div
                key={index}
                className="relative pr-6 pb-4 border-r-2 border-slate-200 last:border-r-0 last:pb-0"
              >
                <div className="absolute -right-2 top-0 w-4 h-4 rounded-full bg-sadat-navy ring-4 ring-white" />
                <div className="flex items-center justify-between mb-1">
                  <StatusBadge status={entry.status} size="sm" />
                  <span className="text-[11px] text-slate-400">
                    {new Date(entry.changedAt).toLocaleString('ar-EG')}
                  </span>
                </div>
                <p className="text-xs text-slate-700 font-semibold mt-1">
                  بواسطة: {entry.changedByName || 'النظام'}
                </p>
                {entry.comments && (
                  <p className="text-xs text-slate-500 mt-1 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    {entry.comments}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
};

