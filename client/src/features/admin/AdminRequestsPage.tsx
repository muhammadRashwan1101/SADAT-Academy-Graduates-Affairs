import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import {
  FileText,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Eye,
  ExternalLink,
  Download,
  GraduationCap,
  ShieldCheck,
  Send,
} from 'lucide-react';
import { toFileUrl } from '@/utils/fileURL';

export const AdminRequestsPage: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Active Review Modal
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [decision, setDecision] = useState<'approved' | 'rejected' | 'action_required'>('approved');
  const [reviewComments, setReviewComments] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchRequests = async () => {
    try {
      setIsLoading(true);
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      if (searchTerm) params.search = searchTerm;

      const res = await api.get('/certificates/admin/requests', { params });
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
    fetchRequests();
  }, [statusFilter]);

  const handleOpenReview = (req: any) => {
    setSelectedRequest(req);
    setDecision('approved');
    setReviewComments('مستوفٍ لكافة الشروط والمتطلبات وتم اعتماد استخراج الشهادة الرسمية.');
    setErrorMsg(null);
  };

  const handleDecisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await api.patch(`/certificates/admin/requests/${selectedRequest._id}/review`, {
        decision,
        comments: reviewComments,
        autoIssue: decision === 'approved',
      });

      if (res.data.success) {
        setSelectedRequest(null);
        fetchRequests();
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'فشل تسجيل قرار المراجعة.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCertTypeName = (t: string) => {
    switch (t) {
      case 'graduation_certificate_ar':
        return 'شهادة تخرج باللغة العربية';
      case 'graduation_certificate_en':
        return 'شهادة تخرج باللغة الإنجليزية';
      case 'detailed_transcript':
        return 'بيان درجات تفصيلي';
      case 'temporary_certificate':
        return 'شهادة تخرج مؤقتة / إفادة';
      case 'wall_diploma':
        return 'شهادة جدارية فاخرة';
      default:
        return t;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            مراجعة طلبات استخراج الشهادات وبيان الدرجات
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            فحص استحقاق الخريجين وتدقيق المستندات واعتماد إصدار الشهادات الرسمية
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
            <option value="submitted">بانتظار المراجعة (Submitted)</option>
            <option value="under_review">قيد الفحص (Under Review)</option>
            <option value="approved">تمت الموافقة (Approved)</option>
            <option value="issued">تم الإصدار والتوليد (Issued)</option>
            <option value="action_required">مطلوب إجراء (Action Required)</option>
            <option value="rejected">مرفوض (Rejected)</option>
          </select>
        </div>

        <div className="w-full sm:w-80">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') fetchRequests();
            }}
            placeholder="بحث برقم الطلب المرجعي أو كود الطالب..."
            className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
          />
        </div>
      </div>

      {/* Requests Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center text-slate-400 text-xs">جاري تحميل طلبات الشهادات...</div>
        ) : requests.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Clock className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-semibold">لا توجد طلبات مطابقة للشروط المحددة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-bold">
                  <th className="py-3.5 px-4">رقم الطلب المرجعي</th>
                  <th className="py-3.5 px-4">اسم الخريج / الكود</th>
                  <th className="py-3.5 px-4">نوع الشهادة المطلوبة</th>
                  <th className="py-3.5 px-4">تاريخ التقديم</th>
                  <th className="py-3.5 px-4">طريقة الاستلام</th>
                  <th className="py-3.5 px-4">الحالة</th>
                  <th className="py-3.5 px-4 text-center">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => (
                  <tr key={req._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {req.requestReference}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800">
                        {req.graduateId?.personalInformation?.fullNameAr || '—'}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">{req.studentId}</div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {getCertTypeName(req.certificateType)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(req.createdAt).toLocaleDateString('ar-EG')}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {req.deliveryMethod === 'digital' ? 'رقمي PDF' : 'ورقي'} ({req.numberOfCopies} نسخة)
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={req.requestStatus} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleOpenReview(req)}
                        className="px-3.5 py-1.5 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-lg transition-colors text-[11px]"
                      >
                        مراجعة واتخاذ قرار
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review & Decision Modal */}
      {selectedRequest && (
        <Modal
          isOpen={!!selectedRequest}
          onClose={() => setSelectedRequest(null)}
          title={`مراجعة طلب اعتماد شهادة: ${selectedRequest.requestReference}`}
          description={`مقدم من الخريج: ${selectedRequest.graduateId?.personalInformation?.fullNameAr} (${selectedRequest.studentId})`}
          maxWidth="2xl"
        >
          <form onSubmit={handleDecisionSubmit} className="space-y-5 text-xs">
            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Applicant Summary */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <span className="font-bold text-slate-700 block">بيانات الخريج الأكاديمية:</span>
              <div className="grid grid-cols-2 gap-3 text-slate-600">
                <div>الكلية: <strong className="text-slate-800">{selectedRequest.graduateId?.academicInformation?.faculty}</strong></div>
                <div>القسم: <strong className="text-slate-800">{selectedRequest.graduateId?.academicInformation?.department}</strong></div>
                <div>دفعة التخرج: <strong className="text-slate-800">{selectedRequest.graduateId?.academicInformation?.graduationYear}</strong></div>
                <div>التقدير: <strong className="text-emerald-700">{selectedRequest.graduateId?.academicInformation?.gradeEquivalent}</strong></div>
              </div>
              <div className="pt-2 border-t border-slate-200 flex items-center gap-2 text-green-800">
                <ShieldCheck className="w-4 h-4 text-green-600 shrink-0" />
                <span>إخلاء الطرف معتمد بنسبة 100% من جميع الأقسام الأربعة.</span>
              </div>
            </div>

            {/* Attached Documents */}
            {selectedRequest.submittedDocumentIds?.length > 0 && (
              <div>
                <span className="font-bold text-slate-700 block mb-2">المستندات المرفقة مع الطلب:</span>
                <div className="space-y-1.5">
                  {selectedRequest.submittedDocumentIds.map((doc: any) => (
                    <div key={doc._id} className="p-2.5 bg-white border border-slate-200 rounded-lg flex items-center justify-between">
                      <span className="font-medium text-slate-800">{doc.title} ({doc.originalFileName})</span>
                      <a
                        href={toFileUrl(doc.fileUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sadat-blue hover:underline font-bold"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>فتح المستند</span>
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Decision Selection */}
            <div>
              <label className="block font-bold text-slate-700 mb-2">القرار الإداري للطلب:</label>
              <div className="grid grid-cols-3 gap-3">
                <label
                  className={`p-3 rounded-xl border-2 flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    decision === 'approved'
                      ? 'border-green-600 bg-green-50 text-green-900 font-bold'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="decision"
                    value="approved"
                    checked={decision === 'approved'}
                    onChange={() => {
                      setDecision('approved');
                      setReviewComments('مستوفٍ لكافة الشروط والمتطلبات وتم اعتماد استخراج الشهادة الرسمية.');
                    }}
                    className="hidden"
                  />
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>اعتماد وإصدار فوري</span>
                </label>

                <label
                  className={`p-3 rounded-xl border-2 flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    decision === 'action_required'
                      ? 'border-amber-600 bg-amber-50 text-amber-900 font-bold'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="decision"
                    value="action_required"
                    checked={decision === 'action_required'}
                    onChange={() => {
                      setDecision('action_required');
                      setReviewComments('مطلوب رفع مستند إضافي موثق.');
                    }}
                    className="hidden"
                  />
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>مطلوب إجراء</span>
                </label>

                <label
                  className={`p-3 rounded-xl border-2 flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    decision === 'rejected'
                      ? 'border-rose-600 bg-rose-50 text-rose-900 font-bold'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="decision"
                    value="rejected"
                    checked={decision === 'rejected'}
                    onChange={() => {
                      setDecision('rejected');
                      setReviewComments('');
                    }}
                    className="hidden"
                  />
                  <XCircle className="w-4 h-4 text-rose-600" />
                  <span>رفض الطلب</span>
                </label>
              </div>
            </div>

            {/* Comments / Reason */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {decision === 'rejected' ? 'سبب الرفض الإلزامي:' : 'ملاحظات وتوجيهات الاعتماد:'}
              </label>
              <textarea
                required={decision === 'rejected'}
                rows={3}
                value={reviewComments}
                onChange={(e) => setReviewComments(e.target.value)}
                placeholder={decision === 'rejected' ? 'يجب إدخال سبب الرفض بالتفصيل...' : 'ملاحظات للمنظومة وسجل التدقيق...'}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-md flex items-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>جاري تسجيل القرار والتوليد...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>تأكيد القرار {decision === 'approved' && 'وتوليد الشهادة الرسمية'}</span>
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

