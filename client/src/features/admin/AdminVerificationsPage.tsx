import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import {
  Building2,
  Search,
  CheckCircle2,
  Clock,
  Eye,
  CreditCard,
  ExternalLink,
} from 'lucide-react';

export const AdminVerificationsPage: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedReq, setSelectedReq] = useState<any>(null);

  const fetchVerifications = async () => {
    try {
      setIsLoading(true);
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      if (search) params.search = search;

      const res = await api.get('/verification/admin/list', { params });
      if (res.data.success) {
        setRequests(res.data.data.requests);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVerifications();
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            استعلامات وتدقيق شهادات الخريجين للشركات
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            متابعة طلبات المصادقة الواردة من قطاع الأعمال وسجلات التحقق والرسوم المسددة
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
            <option value="verified">تم التحقق بنجاح (Verified)</option>
            <option value="pending_payment">بانتظار السداد (Pending Payment)</option>
            <option value="not_found">غير مقيدة بالسجلات (Not Found)</option>
            <option value="revoked">ملغاة (Revoked)</option>
          </select>
        </div>

        <div className="w-full sm:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') fetchVerifications();
            }}
            placeholder="بحث برقم السيريال، اسم المرشح، أو المرجع..."
            className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center text-slate-400 text-xs">جاري تحميل استعلامات الشركات...</div>
        ) : requests.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Building2 className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-semibold">لا توجد طلبات تحقق مطابقة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-bold">
                  <th className="py-3.5 px-4">رقم المرجع</th>
                  <th className="py-3.5 px-4">اسم جهة العمل / الشركة</th>
                  <th className="py-3.5 px-4">الرقم التسلسلي للشهادة</th>
                  <th className="py-3.5 px-4">اسم المرشح المستعلم عنه</th>
                  <th className="py-3.5 px-4">الرسوم والسداد</th>
                  <th className="py-3.5 px-4">نتيجة التحقق</th>
                  <th className="py-3.5 px-4 text-center">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => (
                  <tr key={req._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {req.referenceNumber}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800">
                      {req.companyId?.companyName || 'شركة معتمدة'}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-sadat-navy">
                      {req.certificateSerialNumber}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {req.candidateName}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                        req.paymentStatus === 'completed'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {req.feeAmount} ج.م ({req.paymentStatus === 'completed' ? 'مسدد' : 'معلق'})
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={req.verificationStatus} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => setSelectedReq(req)}
                        className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors text-[11px] inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>معاينة</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedReq && (
        <Modal
          isOpen={!!selectedReq}
          onClose={() => setSelectedReq(null)}
          title={`تفاصيل استعلام التحقق: ${selectedReq.referenceNumber}`}
          description={`الجهة المستعلمة: ${selectedReq.companyId?.companyName}`}
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <div>السيريال المستعلم عنه: <strong className="font-mono text-sadat-navy">{selectedReq.certificateSerialNumber}</strong></div>
              <div>اسم المرشح: <strong className="text-slate-800">{selectedReq.candidateName}</strong></div>
              <div>الغرض: <span>{selectedReq.purpose}</span></div>
              <div>تاريخ الطلب: <span>{new Date(selectedReq.createdAt).toLocaleString('ar-EG')}</span></div>
            </div>

            {selectedReq.resultSnapshot && (
              <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-800 block mb-1">النتيجة المصادق عليها:</span>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div>الاسم المسجل: <strong>{selectedReq.resultSnapshot.studentNameAr || '—'}</strong></div>
                  <div>الكلية: <strong>{selectedReq.resultSnapshot.facultyAr || '—'}</strong></div>
                  <div>التقدير: <strong className="text-emerald-700">{selectedReq.resultSnapshot.gradeEquivalentAr || '—'}</strong></div>
                  <div>دفعة التخرج: <strong>{selectedReq.resultSnapshot.graduationYear || '—'}</strong></div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedReq(null)}
                className="px-4 py-2 bg-sadat-navy text-white font-bold rounded-xl hover:bg-sadat-navyDark"
              >
                إغلاق
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
