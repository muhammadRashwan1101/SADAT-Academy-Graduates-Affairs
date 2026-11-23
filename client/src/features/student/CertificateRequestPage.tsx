import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  FileText,
  AlertCircle,
  CheckCircle2,
  Lock,
  ArrowRight,
  Send,
  Building,
  CreditCard,
  BookOpen,
  ShieldAlert,
} from 'lucide-react';
import { CertificateType } from '../../../../shared/types';

const CERTIFICATE_OPTIONS: Array<{
  type: CertificateType;
  titleAr: string;
  titleEn: string;
  description: string;
  fee: string;
}> = [
  {
    type: 'graduation_certificate_ar',
    titleAr: 'شهادة التخرج باللغة العربية',
    titleEn: 'Bachelor Graduation Certificate (Arabic)',
    description: 'الشهادة الرسمية المعتمدة المؤكدة للحصول على درجة البكالوريوس موجهة للجهات الوطنية.',
    fee: 'مقررة وفق اللائحة',
  },
  {
    type: 'graduation_certificate_en',
    titleAr: 'شهادة التخرج باللغة الإنجليزية',
    titleEn: 'Bachelor Graduation Certificate (English)',
    description: 'شهادة مترجمة ومعتمدة ومطابقة لبيانات جواز السفر للتقديم بالسفارات والمؤسسات الدولية.',
    fee: 'مقررة وفق اللائحة',
  },
  {
    type: 'detailed_transcript',
    titleAr: 'بيان درجات تفصيلي لسنوات الدراسة',
    titleEn: 'Official Academic Transcript of Records',
    description: 'بيان تفصيلي بجميع المقررات والساعات المعتمدة والدرجات التراكمية لكل فصل دراسي.',
    fee: 'مقررة وفق اللائحة',
  },
  {
    type: 'temporary_certificate',
    titleAr: 'شهادة تخرج مؤقتة / إفادة نجاح',
    titleEn: 'Provisional Graduation Statement',
    description: 'إفادة رسمية عاجلة صالحة لمدة 6 أشهر حتى صدور الشهادة الكرتونية الأصلية.',
    fee: 'مقررة وفق اللائحة',
  },
  {
    type: 'wall_diploma',
    titleAr: 'الشهادة الجدارية الرسمية الفاخرة',
    titleEn: 'Official Academic Wall Diploma',
    description: 'شهادة كرتونية مذهبة معدة للإطار وموقعة من معالي أ.د. رئيس الأكاديمية.',
    fee: 'مقررة وفق اللائحة',
  },
];

export const CertificateRequestPage: React.FC = () => {
  const navigate = useNavigate();

  const [clearanceData, setClearanceData] = useState<any>(null);
  const [profileData, setProfileData] = useState<any>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form
  const [selectedType, setSelectedType] = useState<CertificateType>('graduation_certificate_ar');
  const [copies, setCopies] = useState(1);
  const [deliveryMethod, setDeliveryMethod] = useState<'digital' | 'in_person' | 'delegated'>('digital');
  const [purpose, setPurpose] = useState('');
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const checkEligibility = async () => {
      try {
        setIsLoading(true);
        const [clearanceRes, profileRes, docsRes] = await Promise.all([
          api.get('/clearance/my'),
          api.get('/graduates/me'),
          api.get('/documents/my'),
        ]);

        if (clearanceRes.data.success) {
          setClearanceData(clearanceRes.data.data.clearance);
        }
        if (profileRes.data.success) {
          setProfileData(profileRes.data.data.graduate);
        }
        if (docsRes.data.success) {
          setDocuments(docsRes.data.data);
          // Auto select approved documents
          const approved = docsRes.data.data.filter((d: any) => d.reviewStatus === 'approved').map((d: any) => d._id);
          setSelectedDocIds(approved);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    checkEligibility();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await api.post('/certificates/request', {
        certificateType: selectedType,
        numberOfCopies: Number(copies),
        deliveryMethod,
        purpose,
        submittedDocumentIds: selectedDocIds,
      });

      if (res.data.success) {
        navigate('/student/requests');
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'فشل تقديم طلب الشهادة.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 text-center">
        <div className="animate-spin w-10 h-10 border-4 border-sadat-navy border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-sm text-slate-500 font-medium">جاري فحص استحقاق وأهلية طلب الشهادة...</p>
      </div>
    );
  }

  const isClearanceComplete = clearanceData?.overallStatus === 'completed';
  const pendingStages = clearanceData?.stages?.filter((s: any) => s.status !== 'approved') || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            طلب استخراج شهادة تخرج وبيان درجات
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            تقديم طلبات الشهادات الرسمية المعتمدة إلكترونياً ومتابعة إجراءات الاعتماد والإصدار
          </p>
        </div>
      </div>

      {/* BLOCKING CHECK: If clearance incomplete, show blocking screen */}
      {!isClearanceComplete ? (
        <div className="bg-white rounded-2xl border border-amber-300 p-8 shadow-sm space-y-6">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-amber-100 text-amber-700 shrink-0">
              <Lock className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900">
                عذراً، لا يمكنك طلب استخراج شهادة قبل استكمال إخلاء الطرف بالكامل
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                وفقاً للائحة شؤون التعليم والطلاب بأكاديمية السادات للعلوم الإدارية، يشترط حصول الخريج على اعتماد إخلاء الطرف من جميع الأقسام الأربعة المعتمدة قبل التمكن من تقديم طلب استخراج أي شهادة رسمية.
              </p>
            </div>
          </div>

          {/* Outstanding departments */}
          <div className="p-5 bg-amber-50/60 rounded-xl border border-amber-200 space-y-3">
            <span className="text-xs font-bold text-amber-950 block">
              الأقسام المتبقية المطلوب استيفاؤها أولاً ({pendingStages.length} جهات):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {pendingStages.map((stage: any) => (
                <div key={stage.department} className="p-3 rounded-lg bg-white border border-amber-200 text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-slate-800">{stage.departmentNameAr}</span>
                    <StatusBadge status={stage.status} size="sm" />
                  </div>
                  <p className="text-slate-500 text-[11px]">{stage.comments || 'قيد المراجعة الإدارية'}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Link
              to="/student/clearance"
              className="px-5 py-2.5 bg-sadat-navy text-white text-xs font-bold rounded-xl hover:bg-sadat-navyDark transition-colors flex items-center gap-2"
            >
              <span>الانتقال لمتابعة إخلاء الطرف</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/student/documents"
              className="px-5 py-2.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-200 transition-colors"
            >
              رفع إيصال سداد أو مسوغات
            </Link>
          </div>
        </div>
      ) : (
        /* ELIGIBLE: Render the complete Certificate Request Form */
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Eligibility Confirmed Badge */}
          <div className="p-4 bg-green-50 border border-green-200 rounded-2xl flex items-center gap-3 text-xs text-green-900">
            <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
            <div>
              <span className="font-bold block">إخلاء الطرف مكتمل بنجاح:</span>
              <span>أنت مؤهل الآن لتقديم طلب استخراج شهادتك الرسمية. سيتم مراجعة طلبك وإصدار الشهادة إلكترونياً وتوثيقها برمز QR فريد.</span>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Step 1: Select Certificate Type */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-sadat-navy pb-3 border-b border-slate-100 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-sadat-navy text-white text-xs flex items-center justify-center font-bold">1</span>
              <span>اختر نوع الشهادة الرسمية المطلوبة</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {CERTIFICATE_OPTIONS.map((opt) => (
                <div
                  key={opt.type}
                  onClick={() => setSelectedType(opt.type)}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all text-right flex flex-col justify-between ${
                    selectedType === opt.type
                      ? 'border-sadat-navy bg-blue-50/30 ring-2 ring-sadat-navy/10'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900">{opt.titleAr}</span>
                      <input
                        type="radio"
                        name="certificateType"
                        checked={selectedType === opt.type}
                        onChange={() => setSelectedType(opt.type)}
                        className="w-4 h-4 text-sadat-navy focus:ring-sadat-navy"
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 font-sans">{opt.titleEn}</p>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{opt.description}</p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">الرسوم الرسمية:</span>
                    <span className="font-bold text-sadat-blue">{opt.fee}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step 2: Request Details & Delivery Options */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-sadat-navy pb-3 border-b border-slate-100 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-sadat-navy text-white text-xs flex items-center justify-center font-bold">2</span>
              <span>خيارات الاستلام وتفاصيل الطلب</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">عدد النسخ المطلوبة</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={copies}
                  onChange={(e) => setCopies(parseInt(e.target.value, 10) || 1)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 font-sans"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">طريقة الاستلام المفضلة</label>
                <select
                  value={deliveryMethod}
                  onChange={(e: any) => setDeliveryMethod(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
                >
                  <option value="digital">نسخة رقمية معتمدة PDF مع باركود QR (فوري)</option>
                  <option value="in_person">استلام كرتوني شخصي من إدارة الخريجين</option>
                  <option value="delegated">استلام عبر مندوب أو وكيل مفوض</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">الغرض من استخراج الشهادة</label>
                <input
                  type="text"
                  required
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="مثال: التقديم لوظيفة، دراسات عليا..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Step 3: Attached Supporting Documents */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-sadat-navy pb-3 border-b border-slate-100 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-sadat-navy text-white text-xs flex items-center justify-center font-bold">3</span>
              <span>المستندات الثبوتية المرفقة مع الطلب</span>
            </h3>

            {documents.length === 0 ? (
              <p className="text-xs text-slate-400">
                لا توجد مستندات مرفوعة مسبقاً. يمكنك المتابعة أو رفع مستندات من مركز الوثائق.
              </p>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-500 mb-2">
                  حدد المستندات التي ترغب في إرفاقها لملف مراجعة هذا الطلب:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {documents.map((doc) => {
                    const isSelected = selectedDocIds.includes(doc._id);
                    return (
                      <label
                        key={doc._id}
                        className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${
                          isSelected ? 'border-sadat-blue bg-blue-50/40' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedDocIds([...selectedDocIds, doc._id]);
                              } else {
                                setSelectedDocIds(selectedDocIds.filter((id) => id !== doc._id));
                              }
                            }}
                            className="rounded text-sadat-navy focus:ring-sadat-navy"
                          />
                          <span className="font-semibold text-slate-800">{doc.title}</span>
                        </div>
                        <StatusBadge status={doc.reviewStatus} size="sm" />
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Submit Action */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <Link
              to="/student"
              className="px-5 py-3 border border-slate-300 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50"
            >
              إلغاء والعودة
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-8 py-3 bg-sadat-navy hover:bg-sadat-navyDark text-white text-sm font-bold rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>جاري إرسال الطلب...</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>تأكيد وإرسال طلب الشهادة</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

