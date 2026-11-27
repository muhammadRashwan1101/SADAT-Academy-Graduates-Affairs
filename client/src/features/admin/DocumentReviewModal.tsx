import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
  X,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  User,
  Calendar,
  ExternalLink,
  Loader2,
  ChevronDown,
  Link2,
} from 'lucide-react';

const DOC_TYPE_LABELS: Record<string, string> = {
  national_id: 'بطاقة الرقم القومي',
  clearance_receipt: 'إيصال إخلاء الطرف',
  military_service: 'وثيقة التجنيد / الإعفاء العسكري',
  personal_photo: 'صورة شخصية',
  birth_certificate: 'شهادة الميلاد',
  high_school_cert: 'شهادة الثانوية العامة',
  power_of_attorney: 'توكيل رسمي',
  correction_evidence: 'مستند تصحيح بيانات',
  other: 'مستند آخر',
};

const CLEARANCE_DEPT_OPTIONS = [
  { value: '', label: '— لا يوجد تحديث لإخلاء الطرف —' },
  { value: 'student_affairs', label: 'شؤون الطلاب والامتحانات' },
  { value: 'finance', label: 'الحسابات والخزينة' },
  { value: 'library', label: 'المكتبة المركزية والأبحاث' },
  { value: 'military_education', label: 'إدارة التربية العسكرية' },
];

interface Props {
  document: any;
  onClose: () => void;
  onComplete: () => void;
}

export const DocumentReviewModal: React.FC<Props> = ({ document: doc, onClose, onComplete }) => {
  const [decision, setDecision] = useState<'approved' | 'rejected' | 'needs_correction' | ''>('');
  const [comment, setComment] = useState('');
  const [clearanceDept, setClearanceDept] = useState('');
  const [clearanceId, setClearanceId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [clearanceData, setClearanceData] = useState<any>(null);

  // Fetch clearance record if graduate has one
  useEffect(() => {
    const fetchClearance = async () => {
      if (!doc.graduate?._id) return;
      try {
        const res = await api.get(`/clearance/${doc.graduate._id}`);
        if (res.data.success) {
          setClearanceData(res.data.data);
          setClearanceId(res.data.data._id);
        }
      } catch {
        // No clearance record yet — that's fine
      }
    };
    fetchClearance();
  }, [doc.graduate]);

  const handleSubmit = async () => {
    if (!decision) {
      setError('يجب اختيار قرار المراجعة');
      return;
    }
    if ((decision === 'rejected' || decision === 'needs_correction') && !comment.trim()) {
      setError('يجب كتابة سبب أو ملاحظة واضحة عند الرفض أو طلب التصحيح');
      return;
    }
    setError('');

    try {
      setIsSubmitting(true);
      const payload: any = { status: decision, comment };
      if (decision === 'approved' && clearanceDept && clearanceId) {
        payload.clearanceDept = clearanceDept;
        payload.clearanceId = clearanceId;
      }

      const res = await api.patch(`/documents/${doc._id}/review-with-clearance`, payload);
      if (res.data.success) {
        setSuccessMsg(res.data.message);
        setTimeout(onComplete, 1500);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'حدث خطأ أثناء حفظ القرار');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAlreadyReviewed = doc.reviewStatus !== 'pending';
  const fileUrl = doc.fileUrl
    ? `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'}${doc.fileUrl}`
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sadat-navy/10 flex items-center justify-center">
              <FileText className="w-5 h-5 text-sadat-navy" />
            </div>
            <div>
              <h3 className="font-black text-sadat-navy text-sm">مراجعة المستند</h3>
              <p className="text-xs text-slate-500">اتخاذ قرار الاعتماد مع خيار تحديث إخلاء الطرف</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Graduate + Document Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Graduate card */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-1">
                <User className="w-3.5 h-3.5" />
                بيانات الخريج
              </div>
              <p className="font-bold text-slate-900 text-sm">{doc.graduate?.fullNameAr || '—'}</p>
              <p className="text-xs font-mono text-sadat-blue">{doc.graduate?.studentId || '—'}</p>
              {doc.graduate?.studentId && (
                <a
                  href={`/admin/graduates?search=${doc.graduate.studentId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-sadat-blue hover:underline"
                >
                  <ExternalLink className="w-3 h-3" />
                  فتح الملف الأكاديمي
                </a>
              )}
            </div>

            {/* Document card */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-1">
                <FileText className="w-3.5 h-3.5" />
                بيانات المستند
              </div>
              <p className="font-bold text-slate-900 text-sm">{doc.title}</p>
              <p className="text-xs text-slate-500">{DOC_TYPE_LABELS[doc.documentType] || doc.documentType}</p>
              {doc.uploadReason && (
                <div className="p-2 bg-sky-50 border border-sky-200 rounded-lg text-xs text-sadat-navy">
                  <span className="font-bold block text-[11px] text-sadat-blue">سبب الرفع الموضح من الخريج:</span>
                  <span className="font-semibold">{doc.uploadReason}</span>
                </div>
              )}
              <div className="flex items-center gap-1 text-xs text-slate-400">
                <Calendar className="w-3 h-3" />
                {new Date(doc.createdAt).toLocaleDateString('ar-EG', {
                  day: 'numeric', month: 'long', year: 'numeric',
                  hour: '2-digit', minute: '2-digit',
                })}
              </div>
            </div>
          </div>

          {/* File viewer / download */}
          {fileUrl && (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                <span className="text-xs font-bold text-slate-600">معاينة الملف</span>
                <a
                  href={fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-sadat-blue hover:underline font-medium"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  فتح في نافذة جديدة
                </a>
              </div>
              {doc.mimeType?.startsWith('image/') ? (
                <img
                  src={fileUrl}
                  alt={doc.title}
                  className="max-h-64 mx-auto object-contain p-4"
                />
              ) : doc.mimeType === 'application/pdf' ? (
                <iframe
                  src={fileUrl}
                  className="w-full h-64"
                  title={doc.title}
                />
              ) : (
                <div className="p-6 text-center text-xs text-slate-400">
                  <FileText className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p>لا يمكن معاينة هذا النوع من الملفات مباشرة</p>
                  <a href={fileUrl} target="_blank" rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-sadat-blue hover:underline font-medium">
                    <ExternalLink className="w-3.5 h-3.5" />
                    تحميل الملف
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Previous review info */}
          {isAlreadyReviewed && (
            <div className={`p-4 rounded-xl border text-xs space-y-1 ${
              doc.reviewStatus === 'approved'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}>
              <p className="font-bold">
                {doc.reviewStatus === 'approved' ? '✓ تمت الموافقة على هذا المستند سابقاً' : '✗ تم رفض هذا المستند سابقاً'}
              </p>
              {doc.reviewComment && <p>الملاحظة: {doc.reviewComment}</p>}
              {doc.reviewedByName && <p>بواسطة: {doc.reviewedByName}</p>}
              {doc.reviewedAt && <p>في: {new Date(doc.reviewedAt).toLocaleDateString('ar-EG')}</p>}
              <p className="mt-2 font-semibold">يمكنك تعديل القرار أدناه إذا لزم الأمر.</p>
            </div>
          )}

          {/* Decision Section */}
          {!successMsg && (
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-sadat-navy border-b border-slate-100 pb-2">
                اتخاذ القرار
              </h4>

              {/* Decision buttons */}
              <div className="grid grid-cols-3 gap-3">
                <button
                  onClick={() => setDecision('approved')}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all text-xs font-bold ${
                    decision === 'approved'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
                  }`}
                >
                  <CheckCircle2 className="w-6 h-6" />
                  اعتماد المستند
                </button>
                <button
                  onClick={() => setDecision('needs_correction')}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all text-xs font-bold ${
                    decision === 'needs_correction'
                      ? 'border-amber-500 bg-amber-50 text-amber-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-amber-300'
                  }`}
                >
                  <AlertTriangle className="w-6 h-6" />
                  طلب تصحيح
                </button>
                <button
                  onClick={() => setDecision('rejected')}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all text-xs font-bold ${
                    decision === 'rejected'
                      ? 'border-rose-500 bg-rose-50 text-rose-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-rose-300'
                  }`}
                >
                  <XCircle className="w-6 h-6" />
                  رفض المستند
                </button>
              </div>

              {/* Comment field */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  ملاحظة / سبب القرار
                  {(decision === 'rejected' || decision === 'needs_correction') && (
                    <span className="text-rose-500 mr-1">*</span>
                  )}
                </label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                  placeholder={
                    decision === 'approved'
                      ? 'ملاحظة اختيارية...'
                      : decision === 'needs_correction'
                      ? 'اكتب ما يجب تصحيحه أو استكماله...'
                      : 'اكتب سبب الرفض للخريج...'
                  }
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sadat-navy/30 resize-none"
                />
              </div>

              {/* Clearance linking — only shown for approvals */}
              {decision === 'approved' && clearanceData && (
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl space-y-3">
                  <div className="flex items-center gap-2">
                    <Link2 className="w-4 h-4 text-blue-600" />
                    <p className="text-xs font-bold text-blue-800">
                      تحديث تلقائي لإخلاء الطرف (اختياري)
                    </p>
                  </div>
                  <p className="text-xs text-blue-700">
                    عند الموافقة، يمكنك اعتماد قسم محدد من إخلاء الطرف للخريج تلقائياً دون الانتقال لصفحة أخرى.
                  </p>
                  <div className="relative">
                    <select
                      value={clearanceDept}
                      onChange={(e) => setClearanceDept(e.target.value)}
                      className="w-full px-3 py-2.5 border border-blue-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 appearance-none"
                    >
                      {CLEARANCE_DEPT_OPTIONS.map((opt) => {
                        const stage = clearanceData?.stages?.find((s: any) => s.department === opt.value);
                        const isAlreadyApproved = stage?.status === 'approved';
                        return (
                          <option key={opt.value} value={opt.value} disabled={isAlreadyApproved}>
                            {opt.label}
                            {isAlreadyApproved ? ' ✓ (معتمد)' : ''}
                          </option>
                        );
                      })}
                    </select>
                    <ChevronDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                  {clearanceDept && (
                    <p className="text-xs text-emerald-700 font-semibold">
                      ✓ سيتم اعتماد قسم "{CLEARANCE_DEPT_OPTIONS.find((o) => o.value === clearanceDept)?.label}" تلقائياً عند حفظ القرار.
                    </p>
                  )}
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                  {error}
                </div>
              )}
            </div>
          )}

          {/* Success */}
          {successMsg && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-800 font-bold text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              {successMsg}
            </div>
          )}
        </div>

        {/* Footer */}
        {!successMsg && (
          <div className="shrink-0 flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 text-slate-600 text-sm font-bold rounded-xl hover:bg-slate-100 transition-colors"
            >
              إلغاء
            </button>
            <button
              onClick={handleSubmit}
              disabled={!decision || isSubmitting}
              className="flex items-center gap-2 px-6 py-2 bg-sadat-navy text-white text-sm font-bold rounded-xl hover:bg-sadat-blue transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  جاري الحفظ...
                </>
              ) : (
                <>
                  {decision === 'approved' ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : decision === 'rejected' ? (
                    <XCircle className="w-4 h-4" />
                  ) : (
                    <AlertTriangle className="w-4 h-4" />
                  )}
                  حفظ القرار
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
