import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import {
  FileCheck2,
  Building,
  CreditCard,
  BookOpen,
  ShieldAlert,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  History,
  Send,
} from 'lucide-react';
import { ClearanceDepartment, ClearanceStageStatus } from '../../../../shared/types';

export const AdminClearancePage: React.FC = () => {
  const { user } = useAuth();
  const [clearanceRecords, setClearanceRecords] = useState<any[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>(
    user?.role === 'department_reviewer' && user.department ? user.department : ''
  );
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Review Modal State
  const [selectedClearance, setSelectedClearance] = useState<any>(null);
  const [targetDept, setTargetDept] = useState<ClearanceDepartment>('student_affairs');
  const [newStatus, setNewStatus] = useState<ClearanceStageStatus>('approved');
  const [comments, setComments] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchClearance = async () => {
    try {
      setIsLoading(true);
      const params: any = {};
      if (selectedDept) params.department = selectedDept;
      if (search) params.search = search;

      const res = await api.get('/clearance/list', { params });
      if (res.data.success) {
        setClearanceRecords(res.data.data.records);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClearance();
  }, [selectedDept]);

  const handleOpenReview = (record: any, dept: ClearanceDepartment) => {
    setSelectedClearance(record);
    setTargetDept(dept);
    const currentStage = record.stages.find((s: any) => s.department === dept);
    setNewStatus(currentStage ? currentStage.status : 'approved');
    setComments(currentStage ? currentStage.comments || '' : '');
    setErrorMsg(null);
  };

  const handleUpdateStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClearance) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await api.patch(`/clearance/${selectedClearance._id}/stage`, {
        department: targetDept,
        status: newStatus,
        comments,
      });

      if (res.data.success) {
        setSelectedClearance(null);
        fetchClearance();
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'فشل تحديث حالة القسم.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getDeptTitle = (dept: string) => {
    switch (dept) {
      case 'student_affairs':
        return 'شؤون الطلاب والامتحانات';
      case 'finance':
        return 'الحسابات والخزينة';
      case 'library':
        return 'المكتبة المركزية والأبحاث';
      case 'military_education':
        return 'إدارة التربية العسكرية';
      default:
        return dept;
    }
  };

  const isReviewerRestricted = user?.role === 'department_reviewer';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            إدارة ومتابعة مصفوفة إخلاء الطرف
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            اعتماد إخلاء طرف الطلاب من الجهات الأربع وفحص المعلقات المالية والأكاديمية
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="font-bold text-slate-600 shrink-0">تصفية حسب القسم:</span>
          <select
            disabled={isReviewerRestricted}
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white disabled:bg-slate-100"
          >
            {!isReviewerRestricted && <option value="">جميع الأقسام الأربعة</option>}
            <option value="student_affairs">شؤون الطلاب والامتحانات</option>
            <option value="finance">الحسابات والخزينة</option>
            <option value="library">المكتبة المركزية والأبحاث</option>
            <option value="military_education">إدارة التربية العسكرية</option>
          </select>
        </div>

        <div className="w-full sm:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') fetchClearance();
            }}
            placeholder="بحث بكود الطالب..."
            className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
          />
        </div>
      </div>

      {/* Clearance Table Matrix */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center text-slate-400 text-xs">جاري تحميل سجلات إخلاء الطرف...</div>
        ) : clearanceRecords.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <FileCheck2 className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-semibold">لا توجد سجلات مطابقة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-bold">
                  <th className="py-3.5 px-4">كود الطالب</th>
                  <th className="py-3.5 px-4">اسم الخريج</th>
                  <th className="py-3.5 px-4 text-center">شؤون الطلاب</th>
                  <th className="py-3.5 px-4 text-center">الحسابات والخزينة</th>
                  <th className="py-3.5 px-4 text-center">المكتبة المركزية</th>
                  <th className="py-3.5 px-4 text-center">التربية العسكرية</th>
                  <th className="py-3.5 px-4 text-center">الحالة الكلية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clearanceRecords.map((rec) => {
                  const sAffairs = rec.stages.find((s: any) => s.department === 'student_affairs');
                  const sFinance = rec.stages.find((s: any) => s.department === 'finance');
                  const sLibrary = rec.stages.find((s: any) => s.department === 'library');
                  const sMilitary = rec.stages.find((s: any) => s.department === 'military_education');

                  return (
                    <tr key={rec._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-sadat-navy">
                        {rec.studentId}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800">
                        {rec.graduateId?.personalInformation?.fullNameAr || '—'}
                      </td>

                      {/* Student affairs stage */}
                      <td className="py-3.5 px-2 text-center">
                        <button
                          onClick={() => handleOpenReview(rec, 'student_affairs')}
                          disabled={isReviewerRestricted && user?.department !== 'student_affairs'}
                          className="hover:scale-105 transition-transform disabled:hover:scale-100"
                        >
                          <StatusBadge status={sAffairs?.status || 'pending'} size="sm" />
                        </button>
                      </td>

                      {/* Finance stage */}
                      <td className="py-3.5 px-2 text-center">
                        <button
                          onClick={() => handleOpenReview(rec, 'finance')}
                          disabled={isReviewerRestricted && user?.department !== 'finance'}
                          className="hover:scale-105 transition-transform disabled:hover:scale-100"
                        >
                          <StatusBadge status={sFinance?.status || 'pending'} size="sm" />
                        </button>
                      </td>

                      {/* Library stage */}
                      <td className="py-3.5 px-2 text-center">
                        <button
                          onClick={() => handleOpenReview(rec, 'library')}
                          disabled={isReviewerRestricted && user?.department !== 'library'}
                          className="hover:scale-105 transition-transform disabled:hover:scale-100"
                        >
                          <StatusBadge status={sLibrary?.status || 'pending'} size="sm" />
                        </button>
                      </td>

                      {/* Military stage */}
                      <td className="py-3.5 px-2 text-center">
                        <button
                          onClick={() => handleOpenReview(rec, 'military_education')}
                          disabled={isReviewerRestricted && user?.department !== 'military_education'}
                          className="hover:scale-105 transition-transform disabled:hover:scale-100"
                        >
                          <StatusBadge status={sMilitary?.status || 'pending'} size="sm" />
                        </button>
                      </td>

                      {/* Overall status */}
                      <td className="py-3.5 px-4 text-center">
                        <StatusBadge status={rec.overallStatus} size="sm" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Department Stage Modal */}
      {selectedClearance && (
        <Modal
          isOpen={!!selectedClearance}
          onClose={() => setSelectedClearance(null)}
          title={`اعتماد إخلاء طرف: ${getDeptTitle(targetDept)}`}
          description={`للطالب: ${selectedClearance.graduateId?.personalInformation?.fullNameAr || selectedClearance.studentId}`}
          maxWidth="md"
        >
          <form onSubmit={handleUpdateStage} className="space-y-4 text-xs">
            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">القرار / الحالة الجديدة:</label>
              <select
                value={newStatus}
                onChange={(e: any) => setNewStatus(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
              >
                <option value="approved">تمت الموافقة والاعتماد (Approved)</option>
                <option value="action_required">مطلوب إجراء / استيفاء رسوم (Action Required)</option>
                <option value="in_review">قيد الفحص والمراجعة (In Review)</option>
                <option value="rejected">مرفوض مع ذكر المانع (Rejected)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {['rejected', 'action_required'].includes(newStatus)
                  ? 'السبب أو الإجراء المطلوب (إلزامي):'
                  : 'ملاحظات وتوجيهات القسم:'}
              </label>
              <textarea
                required={['rejected', 'action_required'].includes(newStatus)}
                rows={3}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="أدخل توجيهات القسم أو أسباب الرفض أو الرسوم المستحقة..."
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedClearance(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>جاري الحفظ...</span>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>حفظ قرار القسم</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

