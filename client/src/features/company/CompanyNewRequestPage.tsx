import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Modal } from '../../components/common/Modal';
import { FawryPayCheckoutModal } from '../../components/common/FawryPayCheckoutModal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LegacyCertificateUploadForm } from '../../components/verification/LegacyCertificateUploadForm';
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
  Zap,
  FileUp,
} from 'lucide-react';

export const CompanyNewRequestPage: React.FC = () => {
  const navigate = useNavigate();

  const [verificationMode, setVerificationMode] = useState<'digital' | 'legacy'>('digital');
  const [legacySubmittedRef, setLegacySubmittedRef] = useState<string | null>(null);

  const [serialNumber, setSerialNumber] = useState('SADAT-2024-ADM-88F4A1');
  const [candidateName, setCandidateName] = useState('أحمد محمود إبراهيم السيد');
  const [purpose, setPurpose] = useState('التوظيف في وظيفة أخصائي نظم معلومات');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Contract Status State
  const [contractInfo, setContractInfo] = useState<any>(null);
  const [isCheckingContract, setIsCheckingContract] = useState(true);

  // Payment Handoff Modal (for non-contract companies)
  const [paymentModalData, setPaymentModalData] = useState<any>(null);
  const [isPaying, setIsPaying] = useState(false);

  // Result Modal
  const [verificationResult, setVerificationResult] = useState<any>(null);

  useEffect(() => {
    const fetchContract = async () => {
      try {
        setIsCheckingContract(true);
        const res = await api.get('/verification/company/contract-status');
        if (res.data.success) {
          setContractInfo(res.data.data);
        }
      } catch (err) {
        console.warn('Could not load contract status:', err);
      } finally {
        setIsCheckingContract(false);
      }
    };
    fetchContract();
  }, []);

  const hasActiveContract = contractInfo?.canVerifyUnderContract;
  const remainingAllowance = contractInfo?.remainingAllowance ?? 0;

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
        // If handled by contract allowance, result is available immediately!
        if (res.data.data.usedContractAllowance) {
          setVerificationResult(res.data.data.verificationRequest);
          // Refresh contract balance
          setContractInfo((prev: any) => ({
            ...prev,
            remainingAllowance: res.data.data.remainingAllowance,
            canVerifyUnderContract: res.data.data.remainingAllowance > 0,
          }));
        } else {
          // Non-contract flow: open payment modal
          setPaymentModalData(res.data.data);
        }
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
    <div className="space-y-6 max-w-3xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            التحقق من صحة شهادة تخرج
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            اختر التحقق الرقمي الفوري للشهادات الحديثة أو رفع شهادة ورقية قديمة للمراجعة اليدوية بالإدارة
          </p>
        </div>
      </div>

      {/* Verification Mode Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            setVerificationMode('digital');
            setLegacySubmittedRef(null);
          }}
          className={`p-4 rounded-2xl border-2 text-right transition-all flex items-start gap-3 ${
            verificationMode === 'digital'
              ? 'border-sadat-navy bg-white shadow-sm'
              : 'border-slate-200 bg-slate-50/70 hover:bg-white'
          }`}
        >
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            verificationMode === 'digital' ? 'bg-sadat-navy text-white' : 'bg-slate-200 text-slate-600'
          }`}>
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <div className="font-extrabold text-sm text-sadat-navy">شهادة رقمية حديثة (بالسيريال)</div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              تحقق آلي فوري باستخدام الرقم التسلسلي أو رمز QR
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setVerificationMode('legacy')}
          className={`p-4 rounded-2xl border-2 text-right transition-all flex items-start gap-3 ${
            verificationMode === 'legacy'
              ? 'border-sadat-navy bg-white shadow-sm'
              : 'border-slate-200 bg-slate-50/70 hover:bg-white'
          }`}
        >
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            verificationMode === 'legacy' ? 'bg-amber-600 text-white' : 'bg-slate-200 text-slate-600'
          }`}>
            <FileUp className="w-5 h-5" />
          </div>
          <div>
            <div className="font-extrabold text-sm text-sadat-navy">شهادة ورقية قديمة (رفع ملف)</div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              إرفاق صورة الشهادة وبيانات الخريج للمطابقة والاعتماد الإداري اليدوي
            </p>
          </div>
        </button>
      </div>

      {/* Main Request Form */}
      {verificationMode === 'legacy' ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          {legacySubmittedRef ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-black text-sadat-navy">
                تم رفع الشهادة القديمة وإحالتها للمراجعة الإدارية
              </h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                رقم المرجع الخاص بالطلب: <strong className="font-mono text-sadat-navy text-sm">{legacySubmittedRef}</strong>.
                سيقوم فريق الأرشيف بشؤون الخريجين بمراجعة الوثيقة وإشعاركم بالنتيجة فور الاعتماد.
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/company/history')}
                  className="px-5 py-2.5 bg-sadat-navy text-white text-xs font-bold rounded-xl hover:bg-sadat-navyDark"
                >
                  متابعة حالة الطلب في السجل
                </button>
                <button
                  type="button"
                  onClick={() => setLegacySubmittedRef(null)}
                  className="px-4 py-2.5 border border-slate-300 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50"
                >
                  رفع شهادة أخرى
                </button>
              </div>
            </div>
          ) : (
            <LegacyCertificateUploadForm
              mode="company"
              onSuccess={(data) =>
                setLegacySubmittedRef(data?.verificationRequest?.referenceNumber || 'LEG-SUBMITTED')
              }
            />
          )}
        </div>
      ) : (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        {/* Contract Allowance Active Banner */}
        {hasActiveContract ? (
          <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-center gap-3">
            <Zap className="w-6 h-6 text-emerald-600 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm">الاتفاقية المؤسسية مفعلة:</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-200 text-emerald-900">
                  {contractInfo.contract?.contractNumber}
                </span>
              </div>
              <p className="text-emerald-800 mt-0.5">
                رصيد شركتكم المتبقي: <strong>{remainingAllowance} استعلام</strong>. سيتم إجراء التحقق فورياً وخصمه تلقائياً دون الحاجة لسداد فردي.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              <strong>التحقق المؤسسي:</strong> يضمن الحصول على بيان موثوق من السجل الأكاديمي للخريج دون كشف أي بيانات شخصية حساسة.
            </span>
          </div>
        )}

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
              className="w-full p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 font-mono font-bold tracking-wider text-sm text-center"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              يمكنك استخدام السيريال التجريبي المعتمد أعلاه للمعاينة الفورية.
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

          {/* Fee or Allowance Notice */}
          {hasActiveContract ? (
            <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200 flex items-center justify-between">
              <div>
                <span className="font-bold text-emerald-900 text-sm block">طريقة السداد:</span>
                <span className="text-[11px] text-emerald-700">خصم استعلام واحد من رصيد الباقة المؤسسية</span>
              </div>
              <div className="text-right">
                <span className="text-sm font-bold text-emerald-800 bg-white px-3 py-1 rounded-lg border border-emerald-300">
                  مشمول بالتعاقد
                </span>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-200 flex items-center justify-between">
              <div>
                <span className="font-bold text-sadat-navy text-sm block">رسوم المصادقة والتحقق الرسمي:</span>
                <span className="text-[11px] text-slate-500">رسوم مقررة إدارياً تسدد عبر بوابة الدفع الإلكتروني</span>
              </div>
              <div className="text-right">
                <span className="text-xl font-extrabold text-sadat-navy font-mono">350</span>
                <span className="text-xs text-slate-500 mr-1">ج.م</span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-3.5 px-4 text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 text-sm disabled:opacity-50 ${
              hasActiveContract ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-sadat-navy hover:bg-sadat-navyDark'
            }`}
          >
            {isSubmitting ? (
              <span>جاري المعالجة...</span>
            ) : hasActiveContract ? (
              <>
                <Zap className="w-4 h-4 text-amber-300" />
                <span>تحقق فوري من الرصيد التعاقدي ({remainingAllowance} متبقي)</span>
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4 text-amber-300" />
                <span>متابعة وسداد الرسوم للمصادقة</span>
              </>
            )}
          </button>
        </form>
      </div>
      )}

      {/* FawryPay Checkout Gateway Modal (for non-contract requests) */}
      {paymentModalData && (
        <FawryPayCheckoutModal
          isOpen={!!paymentModalData}
          onClose={() => setPaymentModalData(null)}
          intent={{
            paymentIntentId:
              paymentModalData.payment?.paymentIntentId ||
              paymentModalData.verificationRequest?.referenceNumber ||
              'PAY-FAWRY',
            fawryReferenceNumber: paymentModalData.payment?.fawryReferenceNumber,
            amount: paymentModalData.payment?.amount || 350,
            currency: paymentModalData.payment?.currency || 'EGP',
            provider: paymentModalData.payment?.provider,
          }}
          serviceDescription={`رسوم التحقق المؤسسي — مرجع: ${paymentModalData.verificationRequest?.referenceNumber || ''}`}
          isProcessing={isPaying}
          allowFailureSimulation={false}
          onConfirm={(outcome) => {
            if (outcome === 'success') {
              handleConfirmPayment();
            } else {
              setPaymentModalData(null);
            }
          }}
        />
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
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-emerald-900">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                  <div>
                    <h4 className="font-bold text-sm">تم التحقق بنجاح: الشهادة صحيحة ومطابقة</h4>
                    <p className="text-[11px] text-emerald-800">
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
