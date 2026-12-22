import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import {
  FileEdit,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  XCircle,
  ShieldCheck,
} from 'lucide-react';
import { toFileUrl } from '@/utils/fileURL';

export const AdminCorrectionsPage: React.FC = () => {
  const [corrections, setCorrections] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Review Modal
  const [selectedCorr, setSelectedCorr] = useState<any>(null);
  const [status, setStatus] = useState<'escalated' | 'approved' | 'rejected'>('escalated');
  const [assignedAuthority, setAssignedAuthority] = useState('مجلس الكلية ولجنة شؤون التعليم');
  const [decisionNotes, setDecisionNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchCorrections = async () => {
    try {
      setIsLoading(true);
      const params: any = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;

      const res = await api.get('/corrections/admin', { params });
      if (res.data.success) {
        setCorrections(res.data.data.corrections);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCorrections();
  }, [statusFilter]);

  const handleOpenReview = (corr: any) => {
    setSelectedCorr(corr);
    setStatus('approved');
    setAssignedAuthority('الإدارة العامة لشؤون الخريجين والشهادات');
    setDecisionNotes('تمت مراجعة المسوغات الثبوتية ومطابقتها واعتماد تصحيح البيان بالسجل الرسمي.');
    setErrorMsg(null);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCorr) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await api.patch(`/corrections/${selectedCorr._id}/review`, {
        status,
        assignedAuthority,
        decisionNotes,
      });

      if (res.data.success) {
        setSelectedCorr(null);
        fetchCorrections();
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'فشل اتخاذ القرار.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            تصحيح البيانات الأكاديمية والتصعيد للمجالس
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            فحص وتدقيق طلبات تعديل البيانات الرسمية، الإحالة للسلطة المختصة، وتحديث السجلات
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="font-bold text-slate-600 shrink-0">تصفية حسب الحالة:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
          >
            <option value="">جميع الحالات</option>
            <option value="pending">بانتظار المراجعة (Pending)</option>
            <option value="escalated">تم التصعيد للمجلس (Escalated)</option>
            <option value="approved">معتمد ومعدل بالسجل (Approved)</option>
            <option value="rejected">مرفوض (Rejected)</option>
          </select>
        </div>

        <div className="w-full sm:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') fetchCorrections();
            }}
            placeholder="بحث بكود الطالب، البيان، أو القيمة المطلوبة..."
            className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center text-slate-400 text-xs">جاري تحميل طلبات التصحيح...</div>
        ) : corrections.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <FileEdit className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-semibold">لا توجد طلبات تصحيح بيانات مطابقة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-bold">
                  <th className="py-3.5 px-4">كود الطالب</th>
                  <th className="py-3.5 px-4">اسم الخريج</th>
                  <th className="py-3.5 px-4">البيان المراد تصحيحه</th>
                  <th className="py-3.5 px-4">القيمة الحالية</th>
                  <th className="py-3.5 px-4">القيمة المطلوبة</th>
                  <th className="py-3.5 px-4">الجهة المحال إليها</th>
                  <th className="py-3.5 px-4">الحالة</th>
                  <th className="py-3.5 px-4 text-center">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {corrections.map((corr) => (
                  <tr key={corr._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-sadat-navy">
                      {corr.studentId}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {corr.graduateId?.personalInformation?.fullNameAr || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-700">
                      {corr.fieldLabel}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 line-through">
                      {corr.existingValue}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-emerald-700">
                      {corr.requestedValue}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {corr.assignedAuthority}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={corr.status} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleOpenReview(corr)}
                        className="px-3.5 py-1.5 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-lg transition-colors text-[11px]"
                      >
                        مراجعة وقرار
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Decision Modal */}
      {selectedCorr && (
        <Modal
          isOpen={!!selectedCorr}
          onClose={() => setSelectedCorr(null)}
          title={`مراجعة طلب تصحيح: ${selectedCorr.fieldLabel}`}
          description={`للطالب: ${selectedCorr.graduateId?.personalInformation?.fullNameAr || selectedCorr.studentId}`}
          maxWidth="lg"
        >
          <form onSubmit={handleReviewSubmit} className="space-y-4 text-xs">
            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <div className="grid grid-cols-2 gap-3">
                <div>البيان: <strong className="text-slate-800">{selectedCorr.fieldLabel}</strong></div>
                <div>السبب: <span className="text-slate-700">{selectedCorr.reason}</span></div>
                <div>القيمة السابقة: <span className="text-rose-700 line-through">{selectedCorr.existingValue}</span></div>
                <div>القيمة الجديدة: <strong className="text-emerald-700 text-sm">{selectedCorr.requestedValue}</strong></div>
              </div>

              {selectedCorr.evidenceDocumentId && (
                <div className="pt-2 border-t border-slate-200">
                  <a
                    href={toFileUrl(selectedCorr.evidenceDocumentId.fileUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sadat-blue hover:underline font-bold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>معاينة المستند الثبوتي المؤيد للطلب</span>
                  </a>
                </div>
              )}
            </div>

            {/* Decision Radio */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">القرار والإجراء الإداري:</label>
              <div className="grid grid-cols-3 gap-2.5">
                <label
                  className={`p-3 rounded-xl border-2 flex items-center justify-center gap-1.5 cursor-pointer text-center transition-all ${
                    status === 'approved'
                      ? 'border-green-600 bg-green-50 text-green-900 font-bold'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="corrDecision"
                    checked={status === 'approved'}
                    onChange={() => setStatus('approved')}
                    className="hidden"
                  />
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>اعتماد وتحديث السجل</span>
                </label>

                <label
                  className={`p-3 rounded-xl border-2 flex items-center justify-center gap-1.5 cursor-pointer text-center transition-all ${
                    status === 'escalated'
                      ? 'border-blue-600 bg-blue-50 text-blue-900 font-bold'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="corrDecision"
                    checked={status === 'escalated'}
                    onChange={() => setStatus('escalated')}
                    className="hidden"
                  />
                  <ArrowUpRight className="w-4 h-4 text-blue-600" />
                  <span>تصعيد لمجلس الكلية</span>
                </label>

                <label
                  className={`p-3 rounded-xl border-2 flex items-center justify-center gap-1.5 cursor-pointer text-center transition-all ${
                    status === 'rejected'
                      ? 'border-rose-600 bg-rose-50 text-rose-900 font-bold'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="corrDecision"
                    checked={status === 'rejected'}
                    onChange={() => setStatus('rejected')}
                    className="hidden"
                  />
                  <XCircle className="w-4 h-4 text-rose-600" />
                  <span>رفض الطلب</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">الجهة / السلطة صاحبة القرار:</label>
              <input
                type="text"
                required
                value={assignedAuthority}
                onChange={(e) => setAssignedAuthority(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">ملاحظات وقرار الاعتماد:</label>
              <textarea
                required
                rows={3}
                value={decisionNotes}
                onChange={(e) => setDecisionNotes(e.target.value)}
                placeholder="أدخل نص القرار الإداري وسند الموافقة أو الرفض..."
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedCorr(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-sm disabled:opacity-50"
              >
                {isSubmitting ? 'جاري الحفظ...' : 'تأكيد القرار الإداري'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

