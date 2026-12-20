import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useLanguage } from '../../context/LanguageContext';
import {
  FileEdit,
  Send,
  AlertCircle,
  CheckCircle2,
  Lock,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';

const CORRECTION_FIELDS = [
  { value: 'personalInformation.fullNameEn', label: 'الاسم باللغة الإنجليزية (كما بجواز السفر)' },
  { value: 'personalInformation.fullNameAr', label: 'الاسم باللغة العربية (كما بشهادة الميلاد)' },
  { value: 'personalInformation.nationalId', label: 'الرقم القومي' },
  { value: 'personalInformation.birthDate', label: 'تاريخ الميلاد' },
  { value: 'academicInformation.graduationRound', label: 'دور التخرج (مايو / سبتمبر / يناير)' },
  { value: 'academicInformation.gradeEquivalent', label: 'التقدير التراكمي العام' },
  { value: 'other', label: 'بيان أكاديمي أو شخصي آخر' },
];

export const CorrectionPage: React.FC = () => {
  const { t } = useLanguage();
  const [corrections, setCorrections] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Form state
  const [selectedField, setSelectedField] = useState('personalInformation.fullNameEn');
  const [existingValue, setExistingValue] = useState('');
  const [requestedValue, setRequestedValue] = useState('');
  const [reason, setReason] = useState('');
  const [evidenceDocId, setEvidenceDocId] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchCorrections = async () => {
    try {
      setIsLoading(true);
      const [corrRes, docRes, profRes] = await Promise.all([
        api.get('/corrections/my'),
        api.get('/documents/my'),
        api.get('/graduates/me'),
      ]);
      if (corrRes.data.success) {
        setCorrections(corrRes.data.data);
      }
      if (docRes.data.success) {
        setDocuments(docRes.data.data);
      }
      if (profRes.data.success) {
        setProfile(profRes.data.data.graduate);
        setExistingValue(profRes.data.data.graduate?.personalInformation?.fullNameEn || '');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCorrections();
  }, []);

  const handleFieldChange = (fieldVal: string) => {
    setSelectedField(fieldVal);
    if (!profile) return;
    if (fieldVal === 'personalInformation.fullNameEn') {
      setExistingValue(profile.personalInformation?.fullNameEn || '');
    } else if (fieldVal === 'personalInformation.fullNameAr') {
      setExistingValue(profile.personalInformation?.fullNameAr || '');
    } else if (fieldVal === 'personalInformation.nationalId') {
      setExistingValue(profile.personalInformation?.nationalId || '');
    } else if (fieldVal === 'academicInformation.gradeEquivalent') {
      setExistingValue(profile.academicInformation?.gradeEquivalent || '');
    } else {
      setExistingValue('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);
    setIsSubmitting(true);

    const match = CORRECTION_FIELDS.find((f) => f.value === selectedField);
    const fieldLabel = match ? match.label : selectedField;

    try {
      const res = await api.post('/corrections', {
        fieldToCorrect: selectedField,
        fieldLabel,
        existingValue,
        requestedValue,
        reason,
        evidenceDocumentId: evidenceDocId || undefined,
      });

      if (res.data.success) {
        setSuccessMsg('تم رفع طلب تصحيح البيانات بنجاح وسوف يتم تصعيده للجهة المختصة للاعتماد.');
        setRequestedValue('');
        setReason('');
        setEvidenceDocId('');
        fetchCorrections();
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'فشل تقديم طلب التصحيح.');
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
            تصحيح وتعديل البيانات الأكاديمية
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            تقديم طلبات تعديل البيانات المعتمدة مع إرفاق المسوغات الرسمية للتصعيد لمجلس الكلية والاعتماد
          </p>
        </div>
      </div>

      {/* Institutional Policy Alert */}
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-xs text-amber-900">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" />
        <div>
          <span className="font-bold block">إجراء مؤسسي خاضع لسلطة الاعتماد:</span>
          <span>
            لا يتم تعديل السجلات الأكاديمية الرسمية مباشرة إلا بعد مراجعة الوثائق الثبوتية وتصعيد الطلب لعميد الكلية ومجلس شؤون الخريجين، وتسجيل التعديل في سجل التدقيق غير القابل للحذف.
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit space-y-4">
          <h3 className="text-base font-bold text-sadat-navy flex items-center gap-2 pb-3 border-b border-slate-100">
            <FileEdit className="w-5 h-5 text-sadat-blue" />
            <span>طلب تصحيح بيان</span>
          </h3>

          {successMsg && (
            <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">البيان المراد تصحيحه</label>
              <select
                value={selectedField}
                onChange={(e) => handleFieldChange(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
              >
                {CORRECTION_FIELDS.map((field) => (
                  <option key={field.value} value={field.value}>
                    {field.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">القيمة الحالية المسجلة بالسجل</label>
              <input
                type="text"
                required
                value={existingValue}
                onChange={(e) => setExistingValue(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">القيمة الصحيحة المطلوبة</label>
              <input
                type="text"
                required
                value={requestedValue}
                onChange={(e) => setRequestedValue(e.target.value)}
                placeholder="أدخل البيان الصحيح بدقة"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">سبب طلب التصحيح</label>
              <textarea
                required
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="مثال: مطابقة الاسم مع جواز السفر، خطأ إملائي..."
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">المستند الثبوتي المؤيد (اختياري)</label>
              <select
                value={evidenceDocId}
                onChange={(e) => setEvidenceDocId(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
              >
                <option value="">بدون إرفاق (أو اختر من مستنداتك المرفوعة)</option>
                {documents.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>جاري الإرسال...</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>تقديم طلب التصحيح للاعتماد</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Corrections List */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <div>
              <h3 className="text-base font-bold text-sadat-navy">سجل طلبات التصحيح والتصعيد</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                متابعة قرارات السلطات المختصة ومجالس الأكاديمية
              </p>
            </div>
            <span className="text-xs bg-slate-100 text-slate-700 font-bold px-2.5 py-1 rounded-full">
              {corrections.length} طلب
            </span>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-slate-400 text-xs">جاري التحميل...</div>
          ) : corrections.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <FileEdit className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm font-semibold">لا توجد طلبات تصحيح سابقة</p>
              <p className="text-xs mt-1 text-slate-400">
                في حال وجود أي خطأ في اسمك بالإنجليزية أو بياناتك، يمكنك استخدام النموذج لطلب التصحيح رسمياً.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {corrections.map((corr) => (
                <div
                  key={corr._id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/30 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-sadat-navy">{corr.fieldLabel}</span>
                      <StatusBadge status={corr.status} size="sm" />
                    </div>
                    <span className="text-xs text-slate-400">
                      {new Date(corr.createdAt).toLocaleDateString('ar-EG')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white p-3 rounded-lg border border-slate-100">
                    <div>
                      <span className="text-slate-400 block mb-0.5">القيمة السابقة:</span>
                      <span className="line-through text-slate-500 font-medium">{corr.existingValue}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">القيمة الصحيحة المطلوبة:</span>
                      <span className="text-emerald-700 font-bold">{corr.requestedValue}</span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600">
                    <span className="font-bold text-slate-700">السبب: </span>
                    <span>{corr.reason}</span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-[11px] text-slate-500">
                    <span>الجهة المحال إليها: <strong className="text-slate-700">{corr.assignedAuthority}</strong></span>
                    {corr.decisionNotes && (
                      <span className="font-medium text-slate-700">القرار: {corr.decisionNotes}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

