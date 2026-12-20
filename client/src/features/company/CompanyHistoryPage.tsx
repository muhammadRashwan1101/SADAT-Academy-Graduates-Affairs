import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import {
  Clock,
  ShieldCheck,
  Search,
  Eye,
  CreditCard,
  PlusCircle,
  FileText,
} from 'lucide-react';

export const CompanyHistoryPage: React.FC = () => {
  const [history, setHistory] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedReq, setSelectedReq] = useState<any>(null);

  const fetchHistory = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/verification/company/history');
      if (res.data.success) {
        setHistory(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const filteredHistory = history.filter((item) => {
    if (statusFilter && item.verificationStatus !== statusFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return (
        item.certificateSerialNumber.toLowerCase().includes(q) ||
        item.candidateName.toLowerCase().includes(q) ||
        item.referenceNumber.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            سجل استعلامات ومصادقات الشركة
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            أرشيف جميع عمليات التدقيق المنفذة وإيصالات السداد الإلكتروني
          </p>
        </div>

        <Link
          to="/company/new-request"
          className="inline-flex items-center gap-2 px-4 py-2 bg-sadat-navy text-white text-xs font-bold rounded-xl hover:bg-sadat-navyDark transition-colors shadow-sm"
        >
          <PlusCircle className="w-4 h-4" />
          <span>تحقق جديد من شهادة</span>
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="font-bold text-slate-600 shrink-0">تصفية حسب الحالة:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
          >
            <option value="">جميع الحالات</option>
            <option value="verified">تم التحقق ومطابقة (Verified)</option>
            <option value="in_review">قيد المراجعة اليدوية (In Review)</option>
            <option value="pending_payment">بانتظار السداد (Pending)</option>
            <option value="rejected">مرفوضة (Rejected)</option>
            <option value="not_found">غير مقيدة بسجلات الأكاديمية</option>
            <option value="revoked">شهادة ملغاة</option>
          </select>
        </div>

        <div className="w-full sm:w-80">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="بحث بالسيريال، اسم المرشح، المرجع..."
            className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center text-slate-400 text-xs">جاري تحميل سجل الاستعلامات...</div>
        ) : filteredHistory.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Clock className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-semibold">لا توجد سجلات استعلام مطابقة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-bold">
                  <th className="py-3.5 px-4">رقم المرجع</th>
                  <th className="py-3.5 px-4">الرقم التسلسلي للشهادة</th>
                  <th className="py-3.5 px-4">اسم المرشح</th>
                  <th className="py-3.5 px-4">تاريخ الاستعلام</th>
                  <th className="py-3.5 px-4">حالة السداد</th>
                  <th className="py-3.5 px-4">نتيجة التحقق</th>
                  <th className="py-3.5 px-4 text-center">البيان المعتمد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      <div>{item.referenceNumber}</div>
                      {item.verificationType === 'legacy_upload' && (
                        <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-arabic text-[10px] font-bold">
                          شهادة قديمة (مراجعة يدوية)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-sadat-navy">{item.certificateSerialNumber}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">{item.candidateName}</td>
                    <td className="py-3.5 px-4 text-slate-500">{new Date(item.createdAt).toLocaleDateString('ar-EG')}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                        item.paymentStatus === 'completed' || item.paymentStatus === 'contract_allowance'
                          ? 'bg-green-100 text-green-800'
                          : item.paymentStatus === 'waived'
                          ? 'bg-slate-100 text-slate-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {item.paymentStatus === 'completed'
                          ? `مسدد (${item.feeAmount || 350} ج.م)`
                          : item.paymentStatus === 'contract_allowance'
                          ? 'رصيد تعاقدي'
                          : item.paymentStatus === 'waived'
                          ? 'مراجعة أرشيف'
                          : 'غير مسدد'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={item.verificationStatus} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => setSelectedReq(item)}
                        className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors text-[11px] inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>معاينة النتيجة</span>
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
          title={`بيان التحقق المعتمد: ${selectedReq.referenceNumber}`}
          description={`المرشح: ${selectedReq.candidateName}`}
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <div>الرقم المرجعي / السيريال: <strong className="font-mono text-sadat-navy">{selectedReq.certificateSerialNumber}</strong></div>
              <div>المرشح: <strong>{selectedReq.candidateName}</strong></div>
              <div>الغرض: <span>{selectedReq.purpose}</span></div>
              <div>تاريخ التدقيق: <span>{new Date(selectedReq.createdAt).toLocaleString('ar-EG')}</span></div>
              {selectedReq.uploadedCertificate?.fileUrl && (
                <div>
                  الشهادة المرفوعة:{' '}
                  <a
                    href={selectedReq.uploadedCertificate.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sadat-blue font-bold underline"
                  >
                    عرض الملف ({selectedReq.uploadedCertificate.originalFileName})
                  </a>
                </div>
              )}
              {selectedReq.adminReview?.reviewComments && (
                <div className="pt-1 text-slate-700">
                  ملاحظات الإدارة: <strong>{selectedReq.adminReview.reviewComments}</strong>
                </div>
              )}
            </div>

            {selectedReq.resultSnapshot && (
              <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-800 block mb-1">البيانات الأكاديمية المطابقة:</span>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div>الاسم: <strong>{selectedReq.resultSnapshot.studentNameAr}</strong></div>
                  <div>الكلية: <strong>{selectedReq.resultSnapshot.facultyAr}</strong></div>
                  <div>القسم: <strong>{selectedReq.resultSnapshot.specializationAr}</strong></div>
                  <div>التقدير: <strong className="text-emerald-700">{selectedReq.resultSnapshot.gradeEquivalentAr}</strong></div>
                  <div>الدفعة: <strong>دور {selectedReq.resultSnapshot.graduationRound} {selectedReq.resultSnapshot.graduationYear}</strong></div>
                  <div>جهة الاعتماد: <strong>{selectedReq.resultSnapshot.issuingAuthority}</strong></div>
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

