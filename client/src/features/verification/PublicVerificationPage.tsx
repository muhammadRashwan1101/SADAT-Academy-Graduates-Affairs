import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../services/api';
import { Modal } from '../../components/common/Modal';
import {
  GraduationCap,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  ExternalLink,
  Award,
  CreditCard,
  Building,
  Printer,
  RotateCcw,
  Check,
  QrCode,
  Lock,
  ArrowRight,
} from 'lucide-react';

export const PublicVerificationPage: React.FC = () => {
  const { serialNumber: urlSerial } = useParams<{ serialNumber?: string }>();
  const [serialInput, setSerialInput] = useState(urlSerial || 'SADAT-2024-ADM-88F4A1');
  const [payerEmail, setPayerEmail] = useState('');
  const [payerPhone, setPayerPhone] = useState('');

  // Flow State
  // 1: initial search, 2: eligible awaiting payment, 3: verified result, 4: not found
  const [step, setStep] = useState<'search' | 'eligible' | 'verified' | 'not_found'>('search');
  const [eligibilityData, setEligibilityData] = useState<any>(null);
  const [verifiedResult, setVerifiedResult] = useState<any>(null);
  const [paymentData, setPaymentData] = useState<any>(null);

  // Loading & Error states
  const [isChecking, setIsChecking] = useState(false);
  const [isInitiating, setIsInitiating] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // FawryPay Sandbox Modal
  const [showFawryModal, setShowFawryModal] = useState(false);
  const [fawryIntent, setFawryIntent] = useState<any>(null);

  const checkEligibility = async (serial: string) => {
    if (!serial.trim()) return;
    setIsChecking(true);
    setErrorMessage(null);
    setEligibilityData(null);
    setVerifiedResult(null);

    try {
      const res = await api.get(`/verification/public/eligibility/${serial.trim().toUpperCase()}`);
      if (res.data.success) {
        setEligibilityData(res.data.data);
        setStep('eligible');
      }
    } catch (err: any) {
      if (err.response?.status === 404) {
        setStep('not_found');
      } else {
        setErrorMessage(err.response?.data?.message || 'تعذر الاتصال بخادم التحقق المركزي للأكاديمية.');
      }
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    if (urlSerial) {
      setSerialInput(urlSerial);
      checkEligibility(urlSerial);
    }
  }, [urlSerial]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    checkEligibility(serialInput);
  };

  // Step 2 -> Initiate Payment
  const handleProceedToPayment = async () => {
    setIsInitiating(true);
    setErrorMessage(null);

    try {
      const res = await api.post('/verification/public/initiate-payment', {
        serialNumber: serialInput.trim().toUpperCase(),
        payerEmail: payerEmail || undefined,
        payerPhone: payerPhone || undefined,
      });

      if (res.data.success) {
        setFawryIntent(res.data.data);
        setShowFawryModal(true);
      }
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'فشل تهيئة بوابة السداد الإلكتروني.');
    } finally {
      setIsInitiating(false);
    }
  };

  // Step 3 -> Confirm Payment with simulated scenario
  const handleConfirmFawryPayment = async (scenario: 'success' | 'failure' | 'cancelled' = 'success') => {
    if (!fawryIntent) return;
    setIsConfirming(true);
    setErrorMessage(null);

    try {
      const res = await api.post('/verification/public/confirm-payment', {
        paymentIntentId: fawryIntent.paymentIntentId,
        simulateScenario: scenario,
      });

      if (res.data.success) {
        setPaymentData(res.data.data.payment);
        setVerifiedResult(res.data.data.result);
        setShowFawryModal(false);
        setStep('verified');
      }
    } catch (err: any) {
      setShowFawryModal(false);
      setErrorMessage(err.response?.data?.message || 'فشلت عملية السداد من خلال FawryPay.');
    } finally {
      setIsConfirming(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleReset = () => {
    setStep('search');
    setEligibilityData(null);
    setVerifiedResult(null);
    setPaymentData(null);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-arabic" dir="rtl">
      {/* Top Banner */}
      <header className="bg-sadat-navy text-white shadow-md border-b border-slate-700 print:hidden">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sadat-navyDark flex items-center justify-center text-amber-300 ring-2 ring-amber-400/20">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-white">أكاديمية السادات للعلوم الإدارية</h1>
              <p className="text-[11px] text-slate-300">بوابة التحقق والمصادقة الرسمية على شهادات التخرج</p>
            </div>
          </Link>

          <Link
            to="/login"
            className="text-xs font-bold text-slate-200 hover:text-white bg-white/10 hover:bg-white/20 px-3.5 py-1.5 rounded-xl transition-colors"
          >
            تسجيل دخول المنظومة
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-8 space-y-6">
        {/* Step 1: Search Form Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4 print:hidden">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-2 ring-4 ring-emerald-50">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-sadat-navy tracking-tight">
              الاستعلام والتحقق من صحة شهادة التخرج
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              أدخل الرقم التسلسلي المطبوع أسفل الشهادة أو الممسوح عبر رمز QR Code للاستعلام المعتمد
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="space-y-3 pt-2">
            <div className="relative">
              <input
                type="text"
                required
                value={serialInput}
                onChange={(e) => setSerialInput(e.target.value)}
                placeholder="مثال: SADAT-2024-ADM-88F4A1"
                className="w-full p-3.5 pr-12 rounded-xl border-2 border-slate-300 focus:border-sadat-navy focus:ring-2 focus:ring-sadat-navy/20 outline-none text-slate-900 font-mono font-bold tracking-wider text-sm sm:text-base text-center"
              />
              <Search className="w-5 h-5 text-slate-400 absolute right-4 top-4" />
            </div>

            <button
              type="submit"
              disabled={isChecking}
              className="w-full py-3.5 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 text-sm disabled:opacity-50"
            >
              {isChecking ? (
                <span>جاري فحص السجلات المركزية للأكاديمية...</span>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>فحص وجود الشهادة وصلاحيتها</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Global Error Notice */}
        {errorMessage && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Step 2: Eligible Certificate Found — Payment Gate Handoff */}
        {step === 'eligible' && eligibilityData && (
          <div className="bg-white rounded-2xl border-2 border-blue-400 p-6 sm:p-8 shadow-md space-y-6 animate-in fade-in">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-sadat-navy">
                  الشهادة مقيدة بسجلات الأكاديمية وهي مؤهلة للمصادقة
                </h3>
                <p className="text-xs text-slate-500">
                  الرقم التسلسلي: <strong className="font-mono text-slate-800">{eligibilityData.serialNumber}</strong>
                </p>
              </div>
            </div>

            {/* Privacy notice: student details locked until payment */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-slate-700 font-bold">
                <Lock className="w-4 h-4 text-amber-600" />
                <span>حماية الخصوصية ومطابقة الرسوم:</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                وفقاً للائحة المركزية لأكاديمية السادات للعلوم الإدارية، يتطلب استخراج بيان التحقق المعتمد سداد رسوم الخدمة المقررة عبر بوابة الدفع الإلكتروني الحكومية المعتمدة (FawryPay).
              </p>
            </div>

            {/* Fee summary card */}
            <div className="p-4 bg-blue-50/60 rounded-xl border border-blue-200 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-600 block">رسوم الاستعلام والمصادقة الرسمية:</span>
                <span className="font-bold text-sm text-sadat-navy">
                  خدمة التحقق الرقمي الفوري (FawryPay)
                </span>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-sadat-navy font-mono">
                  {eligibilityData.feeAmount}
                </span>
                <span className="text-xs text-slate-600 mr-1">{eligibilityData.currency}</span>
              </div>
            </div>

            {/* Payer info fields (optional receipt) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-600 font-bold block mb-1">
                  البريد الإلكتروني لاستلام الإيصال (اختياري):
                </label>
                <input
                  type="email"
                  value={payerEmail}
                  onChange={(e) => setPayerEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full p-2.5 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="text-slate-600 font-bold block mb-1">
                  رقم الهاتف للتأكيد (اختياري):
                </label>
                <input
                  type="tel"
                  value={payerPhone}
                  onChange={(e) => setPayerPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full p-2.5 border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                onClick={handleProceedToPayment}
                disabled={isInitiating}
                className="w-full sm:flex-1 py-3 px-6 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 text-sm disabled:opacity-50"
              >
                {isInitiating ? (
                  <span>جاري تهيئة بوابة FawryPay...</span>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>متابعة وسداد الرسوم ({eligibilityData.feeAmount} ج.م)</span>
                  </>
                )}
              </button>
              <button
                onClick={handleReset}
                className="w-full sm:w-auto px-4 py-3 border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50 text-xs"
              >
                إلغاء والعودة
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Verified Result Presentation */}
        {step === 'verified' && verifiedResult && (
          <div className="bg-white rounded-2xl border-2 border-emerald-500 shadow-xl overflow-hidden animate-in fade-in">
            {/* Header */}
            <div className="bg-emerald-600 text-white p-6 text-center space-y-1">
              <div className="w-12 h-12 rounded-full bg-white text-emerald-600 flex items-center justify-center mx-auto mb-2 shadow-inner">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black">شهادة معتمدة ومطابقة رسمياً بسجلات الأكاديمية</h3>
              <p className="text-xs text-emerald-100">
                أكاديمية السادات للعلوم الإدارية — الإدارة العامة لشؤون الخريجين
              </p>
            </div>

            {/* Payment & Audit Stamp */}
            {paymentData && (
              <div className="px-6 py-3 bg-emerald-50 border-b border-emerald-200 flex flex-wrap items-center justify-between text-[11px] text-emerald-900 gap-2">
                <div>
                  بوابة السداد: <strong>{paymentData.provider || 'FawryPay'}</strong> • رقم المعاملة: <strong className="font-mono">{paymentData.transactionId}</strong>
                </div>
                <div>
                  تاريخ وتوقيت المصادقة: <strong>{new Date(paymentData.confirmedAt || Date.now()).toLocaleString('ar-EG')}</strong>
                </div>
              </div>
            )}

            {/* Credential Data Grid */}
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400 block mb-0.5">الرقم التسلسلي المعتمد:</span>
                  <span className="font-mono font-bold text-sadat-navy text-sm">
                    {verifiedResult.serialNumber}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">نوع الشهادة الصادرة:</span>
                  <span className="font-bold text-slate-800">
                    {verifiedResult.certificateTitleAr}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">اسم الخريج (بالعربية):</span>
                  <span className="font-bold text-slate-900 text-base">
                    {verifiedResult.studentNameAr}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Graduate Full Name (English):</span>
                  <span className="font-bold text-slate-900 text-base font-sans">
                    {verifiedResult.studentNameEn}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">الكلية المانحة:</span>
                  <span className="font-bold text-slate-800">{verifiedResult.facultyAr}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">التخصص / القسم الأكاديمي:</span>
                  <span className="font-bold text-slate-800">{verifiedResult.specializationAr}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">سنة ودور التخرج:</span>
                  <span className="font-bold text-slate-800">
                    دور {verifiedResult.graduationRound} {verifiedResult.graduationYear}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">التقدير العام التراكمي:</span>
                  <span className="font-bold text-emerald-800 text-sm">
                    {verifiedResult.gradeEquivalentAr}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">تاريخ الإصدار الأكاديمي:</span>
                  <span className="font-bold text-slate-700">
                    {new Date(verifiedResult.issueDate).toLocaleDateString('ar-EG', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">سلطة الاعتماد:</span>
                  <span className="font-bold text-slate-700">{verifiedResult.issuingAuthority}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500 text-center">
                صدر هذا البيان الإلكتروني رسمياً عبر بوابة التحقق الرقمية لأكاديمية السادات للعلوم الإدارية ومربوط بسجل إلكتروني غير قابل للتعديل.
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100 print:hidden">
                <button
                  onClick={handlePrint}
                  className="px-5 py-2.5 bg-sadat-navy text-white text-xs font-bold rounded-xl hover:bg-sadat-blue transition-colors flex items-center gap-1.5 shadow-sm"
                >
                  <Printer className="w-4 h-4" />
                  طباعة بيان التحقق المعتمد
                </button>

                <button
                  onClick={handleReset}
                  className="px-4 py-2.5 border border-slate-300 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition-colors flex items-center gap-1"
                >
                  <RotateCcw className="w-4 h-4" />
                  الاستعلام عن شهادة أخرى
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Not Found */}
        {step === 'not_found' && (
          <div className="bg-white rounded-2xl border-2 border-slate-300 shadow-md p-8 text-center space-y-4 animate-in fade-in">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
              <XCircle className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-800">الشهادة غير مقيدة أو غير صحيحة</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              الرقم التسلسلي المدخل ({serialInput}) غير مسجل بقاعدة بيانات شهادات الخريجين الرسمية بأكاديمية السادات للعلوم الإدارية. لم يتم احتساب أي رسوم مالية.
            </p>
            <button
              onClick={handleReset}
              className="px-6 py-2 bg-sadat-navy text-white text-xs font-bold rounded-xl hover:bg-sadat-navyDark"
            >
              إعادة البحث
            </button>
          </div>
        )}
      </main>

      {/* ── FawryPay Sandbox Payment Handoff Modal ── */}
      {showFawryModal && fawryIntent && (
        <Modal
          isOpen={showFawryModal}
          onClose={() => setShowFawryModal(false)}
          title="بوابة السداد الإلكتروني — FawryPay (Sandbox)"
          description={`رقم المعاملة المرجعي: ${fawryIntent.paymentIntentId}`}
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            {/* Fawry Brand & Order Details */}
            <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">بيان المعاملة:</span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 text-amber-900">
                  {fawryIntent.provider}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span>المبلغ الإجمالي للدفع:</span>
                <strong className="text-base font-black text-emerald-800 font-mono">
                  {fawryIntent.amount} {fawryIntent.currency}
                </strong>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span>كود التحصيل عبر منافذ فوري (Fawry Ref):</span>
                <strong className="text-base font-mono font-bold text-sadat-navy bg-white px-2 py-0.5 rounded border border-amber-300">
                  {fawryIntent.fawryReferenceNumber}
                </strong>
              </div>
              <div className="text-[10px] text-slate-500 text-left">
                صالح للسداد حتى: {new Date(fawryIntent.expiryDate).toLocaleDateString('ar-EG')}
              </div>
            </div>

            {/* Sandbox Notice */}
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 text-[11px] leading-relaxed">
              <strong>بيئة التجربة والاعتماد (Fawry Sandbox):</strong> نظراً للعمل في بيئة التطوير والاعتماد، يمكنك اختبار السيناريوهات المختلفة لسير عمل الدفع أدناه:
            </div>

            {/* Test Simulation Buttons */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={isConfirming}
                onClick={() => handleConfirmFawryPayment('success')}
                className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isConfirming ? (
                  <span>جاري معالجة التحويل...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>سداد ناجح وتأكيد المعاملة (Simulate Success)</span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isConfirming}
                  onClick={() => handleConfirmFawryPayment('failure')}
                  className="py-2 px-3 border border-rose-300 bg-rose-50 text-rose-800 font-bold rounded-xl hover:bg-rose-100 text-[11px] disabled:opacity-50"
                >
                  محاكاة رفض العملية (Decline)
                </button>
                <button
                  type="button"
                  disabled={isConfirming}
                  onClick={() => handleConfirmFawryPayment('cancelled')}
                  className="py-2 px-3 border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-100 text-[11px] disabled:opacity-50"
                >
                  إلغاء المعاملة (Cancel)
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500 print:hidden">
        أكاديمية السادات للعلوم الإدارية — جمهورية مصر العربية © 2026
      </footer>
    </div>
  );
};
