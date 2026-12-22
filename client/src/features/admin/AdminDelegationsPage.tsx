import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import {
  Users2,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Search,
  AlertTriangle,
} from 'lucide-react';
import { toFileUrl } from '@/utils/fileURL';

export const AdminDelegationsPage: React.FC = () => {
  const [delegations, setDelegations] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Review Modal
  const [selectedDel, setSelectedDel] = useState<any>(null);
  const [decisionStatus, setDecisionStatus] = useState<'approved' | 'rejected'>('approved');
  const [comments, setComments] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchDelegations = async () => {
    try {
      setIsLoading(true);
      const params: any = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;

      const res = await api.get('/delegation/admin', { params });
      if (res.data.success) {
        setDelegations(res.data.data.delegations);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDelegations();
  }, [statusFilter]);

  const handleOpenReview = (del: any) => {
    setSelectedDel(del);
    setDecisionStatus('approved');
    setComments('تم التحقق من صفة القرابة وصحة التوكيل والموافقة على الاستلام.');
    setErrorMsg(null);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDel) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await api.patch(`/delegation/${selectedDel._id}/review`, {
        status: decisionStatus,
        comments,
      });

      if (res.data.success) {
        setSelectedDel(null);
        fetchDelegations();
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'فشل تسجيل قرار التوكيل.');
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
            إدارة طلبات توكيل استلام الشهادات
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            مراجعة صلاحيات وأوراق ممثلي الخريجين واعتماد تسليم الشهادات الرسمية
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
            <option value="approved">معتمد (Approved)</option>
            <option value="rejected">مرفوض (Rejected)</option>
          </select>
        </div>

        <div className="w-full sm:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') fetchDelegations();
            }}
            placeholder="بحث باسم الوكيل، الرقم القومي، أو كود الخريج..."
            className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center text-slate-400 text-xs">جاري تحميل طلبات التوكيل...</div>
        ) : delegations.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Users2 className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-semibold">لا توجد طلبات توكيل مطابقة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-bold">
                  <th className="py-3.5 px-4">كود الخريج الأصلي</th>
                  <th className="py-3.5 px-4">اسم المندوب / الوكيل</th>
                  <th className="py-3.5 px-4">الرقم القومي للوكيل</th>
                  <th className="py-3.5 px-4">صلة القرابة / الصفة</th>
                  <th className="py-3.5 px-4">رقم الهاتف</th>
                  <th className="py-3.5 px-4">الحالة</th>
                  <th className="py-3.5 px-4 text-center">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {delegations.map((del) => (
                  <tr key={del._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-sadat-navy">
                      {del.studentId}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800">
                      {del.representativeName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {del.representativeNationalId}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {del.relationship}
                    </td>
                    <td className="py-3.5 px-4 font-sans text-slate-600">
                      {del.representativePhone}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={del.status} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleOpenReview(del)}
                        className="px-3.5 py-1.5 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-lg transition-colors text-[11px]"
                      >
                        مراجعة واعتماد
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedDel && (
        <Modal
          isOpen={!!selectedDel}
          onClose={() => setSelectedDel(null)}
          title={`مراجعة طلب توكيل الخريج: ${selectedDel.studentId}`}
          description={`المندوب المفوض: ${selectedDel.representativeName}`}
          maxWidth="md"
        >
          <form onSubmit={handleReviewSubmit} className="space-y-4 text-xs">
            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1.5">
              <div>الرقم القومي للوكيل: <strong className="font-mono">{selectedDel.representativeNationalId}</strong></div>
              <div>صلة القرابة: <strong>{selectedDel.relationship}</strong></div>
              <div>سبب التوكيل: <span>{selectedDel.reason}</span></div>
              {selectedDel.powerOfAttorneyDocumentId && (
                <div className="pt-2 border-t border-slate-200">
                  <a
                    href={toFileUrl(selectedDel.powerOfAttorneyDocumentId.fileUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sadat-blue hover:underline font-bold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>معاينة مستند التوكيل المرفق</span>
                  </a>
                </div>
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">القرار الإداري:</label>
              <div className="grid grid-cols-2 gap-3">
                <label
                  className={`p-3 rounded-xl border-2 flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    decisionStatus === 'approved'
                      ? 'border-green-600 bg-green-50 text-green-900 font-bold'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="delDecision"
                    checked={decisionStatus === 'approved'}
                    onChange={() => {
                      setDecisionStatus('approved');
                      setComments('تم التحقق من صفة القرابة والموافقة على الاستلام.');
                    }}
                    className="hidden"
                  />
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>اعتماد التوكيل</span>
                </label>

                <label
                  className={`p-3 rounded-xl border-2 flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    decisionStatus === 'rejected'
                      ? 'border-rose-600 bg-rose-50 text-rose-900 font-bold'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="delDecision"
                    checked={decisionStatus === 'rejected'}
                    onChange={() => {
                      setDecisionStatus('rejected');
                      setComments('');
                    }}
                    className="hidden"
                  />
                  <XCircle className="w-4 h-4 text-rose-600" />
                  <span>رفض التوكيل</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {decisionStatus === 'rejected' ? 'سبب الرفض (إلزامي):' : 'ملاحظات:'}
              </label>
              <textarea
                required={decisionStatus === 'rejected'}
                rows={3}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="أدخل ملاحظات القرار الإداري..."
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedDel(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-sm disabled:opacity-50"
              >
                {isSubmitting ? 'جاري الحفظ...' : 'تأكيد القرار'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

