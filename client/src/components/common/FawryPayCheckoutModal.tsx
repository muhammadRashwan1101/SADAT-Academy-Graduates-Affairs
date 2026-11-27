import React, { useState } from 'react';
import {
  CreditCard,
  Store,
  Smartphone,
  ShieldCheck,
  Lock,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowRight,
  Loader2,
} from 'lucide-react';

export interface FawryIntentInfo {
  paymentIntentId: string;
  fawryReferenceNumber?: string;
  amount: number;
  currency?: string;
  provider?: string;
  expiryDate?: string | Date;
}

interface FawryPayCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  intent: FawryIntentInfo;
  merchantTitle?: string;
  serviceDescription?: string;
  isProcessing: boolean;
  onConfirm: (outcome: 'success' | 'failure' | 'cancelled') => void;
  allowFailureSimulation?: boolean;
}

type PaymentTab = 'card' | 'ref' | 'wallet';

export const FawryPayCheckoutModal: React.FC<FawryPayCheckoutModalProps> = ({
  isOpen,
  onClose,
  intent,
  merchantTitle = 'أكاديمية السادات للعلوم الإدارية',
  serviceDescription = 'رسوم خدمة التحقق والمصادقة الرقمية',
  isProcessing,
  onConfirm,
  allowFailureSimulation = true,
}) => {
  const [activeTab, setActiveTab] = useState<PaymentTab>('card');
  const [step, setStep] = useState<'input' | 'otp' | 'processing'>('input');

  // Card form state (pre-populated or forgiving in dev)
  const [cardNumber, setCardNumber] = useState('4111 1111 1111 1111');
  const [cardHolder, setCardHolder] = useState('SADAT GRADUATE / HR');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('123');
  const [otp, setOtp] = useState('123456');

  // Wallet state
  const [walletPhone, setWalletPhone] = useState('01001234567');
  const [copiedRef, setCopiedRef] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  const refNumber = intent.fawryReferenceNumber || intent.paymentIntentId;
  const currency = intent.currency || 'EGP';

  const handleCopyRef = () => {
    navigator.clipboard?.writeText(refNumber);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const formatCardNumber = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const handleCardProceed = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const digits = cardNumber.replace(/\s+/g, '');
    if (digits.length < 12) {
      setFormError('يرجى إدخال رقم بطاقة صحيح (16 رقم)');
      return;
    }
    setStep('otp');
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (otp.trim().length < 4) {
      setFormError('يرجى إدخال رمز التحقق المرسل (OTP)');
      return;
    }
    setStep('processing');
    onConfirm('success');
  };

  const handleWalletSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (walletPhone.trim().length < 10) {
      setFormError('يرجى إدخال رقم محفظة إلكترونية صحيح');
      return;
    }
    setStep('processing');
    onConfirm('success');
  };

  const handleRefConfirm = () => {
    setStep('processing');
    onConfirm('success');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div
        className="absolute inset-0 bg-slate-900/65 backdrop-blur-sm"
        onClick={isProcessing ? undefined : onClose}
      />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Authentic FawryPay Branded Header */}
        <div className="bg-[#003B73] text-white px-5 py-4 flex items-center justify-between border-b-4 border-[#FFD100]">
          <div className="flex items-center gap-3">
            <div className="px-2.5 py-1 rounded-lg bg-[#FFD100] text-[#003B73] font-black text-sm tracking-tight shadow-sm">
              Fawry<span className="font-bold">Pay</span>
            </div>
            <div>
              <div className="text-xs font-bold text-white leading-tight">{merchantTitle}</div>
              <div className="text-[10px] text-sky-200 font-mono">{intent.paymentIntentId}</div>
            </div>
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            className="p-1.5 rounded-lg text-sky-200 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Order Amount Summary Bar */}
        <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-500 font-medium">{serviceDescription}</div>
            <div className="text-xs font-bold text-slate-800 mt-0.5 flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-emerald-600" />
              <span>اتصال مشفر 256-bit SSL</span>
            </div>
          </div>
          <div className="text-left">
            <div className="text-[10px] text-slate-500">المبلغ المستحق</div>
            <div className="text-lg font-black text-[#003B73] font-mono">
              {intent.amount} <span className="text-xs font-bold">{currency}</span>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {formError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {step === 'otp' ? (
            /* ── 3D Secure OTP Step ── */
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-center space-y-2">
                <ShieldCheck className="w-8 h-8 text-[#003B73] mx-auto" />
                <h4 className="font-bold text-sm text-[#003B73]">
                  التحقق الآمن من البطاقة (3D Secure)
                </h4>
                <p className="text-xs text-slate-600">
                  تم إرسال رمز تحقق (OTP) مكون من 6 أرقام إلى رقم الهاتف المسجل لدى البنك.
                  <span className="block text-[11px] text-sky-700 font-semibold mt-1">
                    (رمز الاختبار في بيئة التطوير: <span className="font-mono">123456</span>)
                  </span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  أدخل رمز التحقق (OTP)
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                  className="w-full text-center tracking-[0.4em] font-mono font-bold text-lg py-2.5 px-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#003B73] outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setStep('input')}
                  className="px-3 py-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-1"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>رجوع</span>
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="flex-1 py-2.5 px-4 bg-[#003B73] hover:bg-[#002952] text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>جاري تنفيذ الخصم وتأكيد المعاملة...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#FFD100]" />
                      <span>تأكيد الدفع ({intent.amount} {currency})</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Payment Method Tabs */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => { setActiveTab('card'); setFormError(null); }}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    activeTab === 'card'
                      ? 'border-[#003B73] bg-sky-50 text-[#003B73] shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>بطاقة بنكية</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setActiveTab('ref'); setFormError(null); }}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    activeTab === 'ref'
                      ? 'border-[#003B73] bg-amber-50 text-[#003B73] shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Store className="w-4 h-4" />
                  <span>كود فوري</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setActiveTab('wallet'); setFormError(null); }}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    activeTab === 'wallet'
                      ? 'border-[#003B73] bg-sky-50 text-[#003B73] shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  <span>محفظة إلكترونية</span>
                </button>
              </div>

              {/* TAB 1: Credit / Debit Card */}
              {activeTab === 'card' && (
                <form onSubmit={handleCardProceed} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      رقم البطاقة (Visa / Mastercard / Meeza)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                      placeholder="4111 1111 1111 1111"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono text-sm focus:ring-2 focus:ring-[#003B73] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">الاسم على البطاقة</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-[#003B73] outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">تاريخ الانتهاء</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={expiry}
                        onChange={(e) => setExpiry(e.target.value)}
                        placeholder="MM/YY"
                        maxLength={5}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-[#003B73] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">رمز الأمان (CVV)</label>
                      <input
                        type="password"
                        dir="ltr"
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value)}
                        maxLength={4}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-[#003B73] outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full py-2.5 px-4 bg-[#003B73] hover:bg-[#002952] text-white font-bold rounded-xl shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#FFD100]" />
                    <span>المتابعة للدفع ({intent.amount} {currency})</span>
                  </button>
                </form>
              )}

              {/* TAB 2: Fawry Reference Code */}
              {activeTab === 'ref' && (
                <div className="space-y-3 text-xs">
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-2">
                    <div className="text-[11px] font-bold text-amber-900">
                      الرقم المرجعي للسداد عبر منافذ فوري (Fawry Reference)
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-2xl font-black font-mono tracking-wider text-[#003B73] bg-white px-4 py-1.5 rounded-xl border border-amber-300 shadow-xs">
                        {refNumber}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyRef}
                        className="p-2 rounded-xl bg-white border border-amber-300 text-slate-700 hover:bg-amber-100 transition-colors"
                        title="نسخ الكود"
                      >
                        {copiedRef ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {intent.expiryDate && (
                      <div className="text-[10px] text-amber-800">
                        صالح للسداد حتى: {new Date(intent.expiryDate).toLocaleDateString('ar-EG')}
                      </div>
                    )}
                  </div>

                  <ol className="text-[11px] text-slate-600 space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <li>1. توجه إلى أقرب منفذ فوري أو افتح تطبيق myFawry.</li>
                    <li>2. اختر خدمة مدفوعات الجامعات / فوري باي (كود الخدمة 788).</li>
                    <li>3. أدخل الرقم المرجعي أعلاه وسدد المبلغ ثم اضغط تأكيد السداد.</li>
                  </ol>

                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={handleRefConfirm}
                    className="w-full py-2.5 px-4 bg-[#FFD100] hover:bg-[#f2c600] text-[#003B73] font-black rounded-xl shadow-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>جاري التحقق من السداد...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>تأكيد إتمام السداد عبر فوري</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* TAB 3: Mobile Wallet */}
              {activeTab === 'wallet' && (
                <form onSubmit={handleWalletSubmit} className="space-y-3 text-xs">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600">
                    يدعم محافظ: فودافون كاش، أورنج كاش، اتصالات كاش، و InstaPay.
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      رقم الهاتف المسجل بالمحفظة
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      value={walletPhone}
                      onChange={(e) => setWalletPhone(e.target.value)}
                      placeholder="01001234567"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono text-sm focus:ring-2 focus:ring-[#003B73] outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full py-2.5 px-4 bg-[#003B73] hover:bg-[#002952] text-white font-bold rounded-xl shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>جاري تأكيد السداد من المحفظة...</span>
                      </>
                    ) : (
                      <>
                        <Smartphone className="w-4 h-4 text-[#FFD100]" />
                        <span>إرسال طلب السداد وتأكيده</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </>
          )}

          {/* Forgiving Development Sandbox Quick Controls */}
          <div className="pt-3 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
              <span className="font-bold text-slate-500">
                بيئة التطوير (Sandbox Quick Actions):
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => onConfirm('success')}
                  className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold hover:bg-emerald-100 disabled:opacity-50"
                >
                  تأكيد فوري (Dev)
                </button>
                {allowFailureSimulation && (
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => onConfirm('failure')}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-bold hover:bg-rose-100 disabled:opacity-50"
                  >
                    محاكاة رفض
                  </button>
                )}
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => onConfirm('cancelled')}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 border border-slate-200 font-bold hover:bg-slate-200 disabled:opacity-50"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
