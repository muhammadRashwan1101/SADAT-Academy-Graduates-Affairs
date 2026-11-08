import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  Send,
  Building,
  GraduationCap,
  Award,
} from 'lucide-react';

export const CompanyNewRequestPage: React.FC = () => {
  const navigate = useNavigate();

  const [serialNumber, setSerialNumber] = useState('SADAT-2024-ADM-88F4A1');
  const [candidateName, setCandidateName] = useState('أحمد محمود إبراهيم السيد');
  const [purpose, setPurpose] = useState('التوظيف في وظيفة أخصائي نظم معلومات');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Payment Handoff Modal
  const [paymentModalData, setPaymentModalData] = useState<any>(null);
  const [isPaying, setIsPaying] = useState(false);

  // Result Modal
  const [verificationResult, setVerificationResult] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await api.post('/verification/company/request', {
        certificateSerialNumber: serialNumber,
        candidateName,
        purpose,
      });

      if (res.data.success) {
        setPaymentModalData(res.data.data);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'فشل تقديم طلب التحقق.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!paymentModalData) return;
    setIsPaying(true);

    try {
      const reqId = paymentModalData.verificationRequest._id;
      const res = await api.post(`/verification/company/${reqId}/confirm-payment`);

      if (res.data.success) {
        setVerificationResult(res.data.data);
        setPaymentModalData(null);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'فشلت عملية تأكيد السداد');
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200">
        <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
          التحقق الرقمي من صحة شهادة تخرج
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          إجراء تدقيق ومصادقة إلكترونية رسمية معتمدة من قاعدة بيانات أكاديمية السادات
        </p>
      </div>

      {/* Main Request Form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>
            <strong>التحقق المؤسسي:</strong> يضمن الحصول على بيان مؤكد وموثوق من السجل الأكاديمي الرسمي للخريج مع الحفاظ على الخصوصية وعدم كشف أي بيانات شخصية حساسة.
          </span>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              الرقم التسلسلي للشهادة (Serial Number) المدون عليها:
            </label>
            <input
              type="text"
              required
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              placeholder="مثال: SADAT-2024-ADM-88F4A1"
              className="w-full p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 font-mono font-bold tracking-wider text-sm"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              يمكنك نسخ السيريال التجريبي المعتمد أعلاه للمعاينة الفورية.
            </p>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              اسم المرشح / المتقدم للوظيفة كما هو بالشهادة:
            </label>
            <input
              type="text"
              required
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value)}
              placeholder="الاسم الرباعي للمرشح"
              className="w-full p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 text-sm"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              الغرض من التحقق والمصادقة:
            </label>
            <input
              type="text"
              required
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="مثال: التعيين بوظيفة مهندس برمجيات، ترقية، تدقيق سنوي..."
              className="w-full p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 text-sm"
            />
          </div>

          {/* Fee notice */}
          <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-200 flex items-center justify-between">
            <div>
              <span className="font-bold text-sadat-navy text-sm block">رسوم المصادقة والتحقق الرسمي:</span>
              <span className="text-[11px] text-slate-500">رسوم مقررة إدارياً تسدد عبر بوابة الدفع الإلكتروني</span>
            </div>
            <div className="text-right">
              <span className="text-xl font-extrabold text-sadat-navy font-sans">350</span>
              <span className="text-xs text-slate-500 mr-1">ج.م</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-4 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 text-sm disabled:opacity-50"
          >
            {isSubmitting ? (
              <span>جاري المعالجة...</span>
            ) : (
              <>
                <CreditCard className="w-4 h-4 text-amber-300" />
                <span>متابعة وسداد الرسوم للمصادقة</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Payment Handoff / Simulated Gateway Modal */}
      {paymentModalData && (
        <Modal
          isOpen={!!paymentModalData}
          onClose={() => setPaymentModalData(null)}
          title="بوابة سداد رسوم التحقق الإلكتروني (محاكاة)"
          description={`المرجع: ${paymentModalData.verificationRequest?.referenceNumber}`}
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between font-bold text-slate-700">
                <span>المبلغ الإجمالي المستحق:</span>
                <span className="text-lg text-emerald-800 font-sans">
                  {paymentModalData.payment?.amount} {paymentModalData.payment?.currency}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-500 text-[11px]">
                <span>بوابة الدفع:</span>
                <span>{paymentModalData.payment?.provider}</span>
              </div>
              <div className="flex items-center justify-between text-slate-500 text-[11px]">
                <span>رقم تفويض الدفع:</span>
                <span className="font-mono">{paymentModalData.payment?.paymentIntentId}</span>
              </div>
            </div>

            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-[11px]">
              <strong>محول الدفع للتطوير (Mock Adapter):</strong> نظراً لعدم توفر حساب الربط البنكي المباشر، يتم محاكاة تأكيد السداد وإصدار إشعار التحقق الفوري.
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPaymentModalData(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={isPaying}
                onClick={handleConfirmPayment}
                className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl transition-all shadow-md flex items-center gap-1.5 disabled:opacity-50"
              >
                {isPaying ? (
                  <span>جاري تأكيد السداد...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تأكيد السداد واستلام النتيجة</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Verification Result Modal */}
      {verificationResult && (
        <Modal
          isOpen={!!verificationResult}
          onClose={() => {
            setVerificationResult(null);
            navigate('/company/history');
          }}
          title="نتيجة التحقق والمصادقة الأكاديمية الرسمية"
          description={`الرقم المرجعي: ${verificationResult.referenceNumber}`}
          maxWidth="lg"
        >
          <div className="space-y-4 text-xs">
            {verificationResult.verificationStatus === 'verified' ? (
              <div className="space-y-4">
                <div className="p-4 bg-green-50 border border-green-200 rounded-xl flex items-center gap-3 text-green-900">
                  <CheckCircle2 className="w-6 h-6 text-green-600 shrink-0" />
                  <div>
                    <h4 className="font-bold text-sm">تم التحقق بنجاح: الشهادة صحيحة ومعتمدة</h4>
                    <p className="text-[11px] text-green-800">
                      الشهادة مطابقة تماماً لسجلات الخريجين بأكاديمية السادات للعلوم الإدارية.
                    </p>
                  </div>
                </div>

                {/* Credential Facts */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2.5">
                  <div className="grid grid-cols-2 gap-3 text-slate-700">
                    <div>الاسم الكامل للخريج: <strong className="text-slate-900 block mt-0.5">{verificationResult.resultSnapshot?.studentNameAr}</strong></div>
                    <div>English Name: <strong className="text-slate-900 block mt-0.5 font-sans">{verificationResult.resultSnapshot?.studentNameEn}</strong></div>
                    <div>الكلية: <strong className="text-slate-900 block mt-0.5">{verificationResult.resultSnapshot?.facultyAr}</strong></div>
                    <div>التخصص: <strong className="text-slate-900 block mt-0.5">{verificationResult.resultSnapshot?.specializationAr}</strong></div>
                    <div>دفعة التخرج: <strong className="text-slate-900 block mt-0.5">دور {verificationResult.resultSnapshot?.graduationRound} {verificationResult.resultSnapshot?.graduationYear}</strong></div>
                    <div>التقدير العام: <strong className="text-emerald-800 block mt-0.5 text-sm">{verificationResult.resultSnapshot?.gradeEquivalentAr}</strong></div>
                    <div>تاريخ الإصدار الرسمي: <strong className="text-slate-900 block mt-0.5">{new Date(verificationResult.resultSnapshot?.issueDate).toLocaleDateString('ar-EG')}</strong></div>
                    <div>جهة الإصدار: <strong className="text-slate-900 block mt-0.5">{verificationResult.resultSnapshot?.issuingAuthority}</strong></div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 flex items-center gap-3">
                <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0" />
                <div>
                  <h4 className="font-bold text-sm">الشهادة غير معتمدة أو غير مقيدة</h4>
                  <p className="text-[11px]">{verificationResult.resultSnapshot?.notes || 'الرقم التسلسلي غير مسجل بسجلات الأكاديمية.'}</p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setVerificationResult(null);
                  navigate('/company/history');
                }}
                className="px-5 py-2.5 bg-sadat-navy text-white font-bold rounded-xl hover:bg-sadat-navyDark"
              >
                حفظ وإغلاق
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
