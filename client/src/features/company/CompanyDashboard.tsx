import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { SadatLoader } from '../../components/common/SadatLoader';
import {
  Building2,
  ShieldCheck,
  Clock,
  CreditCard,
  PlusCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Zap,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';

export const CompanyDashboard: React.FC = () => {
  const { user, profile } = useAuth();
  const { t, direction } = useLanguage();
  const [history, setHistory] = useState<any[]>([]);
  const [contractInfo, setContractInfo] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Contract Request Modal
  const [showContractModal, setShowContractModal] = useState(false);
  const [requestedQuota, setRequestedQuota] = useState(50);
  const [planName, setPlanName] = useState('باقة التحقق المؤسسي الفضية (50 استعلام)');
  const [contractNotes, setContractNotes] = useState('');
  const [isSubmittingContract, setIsSubmittingContract] = useState(false);
  const [contractSuccessMsg, setContractSuccessMsg] = useState<string | null>(null);

  const loadCompanyData = async () => {
    try {
      setIsLoading(true);
      const [historyRes, contractRes] = await Promise.all([
        api.get('/verification/company/history'),
        api.get('/verification/company/contract-status').catch(() => ({ data: { success: false } })),
      ]);

      if (historyRes.data.success) {
        setHistory(historyRes.data.data);
      }
      if (contractRes.data?.success) {
        setContractInfo(contractRes.data.data);
      }
    } catch (err) {
      console.error('Error loading company data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCompanyData();
  }, []);

  const handleContractSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingContract(true);
    setContractSuccessMsg(null);

    try {
      const res = await api.post('/verification/company/contract-request', {
        requestedQuota,
        planName,
        notes: contractNotes,
      });

      if (res.data.success) {
        setContractSuccessMsg('تم تقديم طلب الاتفاقية المؤسسية بنجاح وهو قيد المراجعة الإدارية.');
        setTimeout(() => {
          setShowContractModal(false);
          setContractSuccessMsg(null);
          loadCompanyData();
        }, 1500);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'فشل تقديم طلب الاتفاقية');
    } finally {
      setIsSubmittingContract(false);
    }
  };

  if (isLoading) {
    return <SadatLoader message={t('cmp_loading', 'جاري تحميل لوحة جهة العمل...', 'Loading employer dashboard...')} />;
  }

  const verifiedCount = history.filter((h) => h.verificationStatus === 'verified').length;
  const pendingPaymentCount = history.filter((h) => h.paymentStatus === 'pending').length;
  const contract = contractInfo?.contract;
  const hasActiveContract = contractInfo?.canVerifyUnderContract;
  const remainingAllowance = contractInfo?.remainingAllowance ?? 0;
  const totalAllowance = contract?.totalAllowance || 0;
  const usedAllowance = contract?.usedAllowance || 0;
  const usedPct = totalAllowance > 0 ? Math.round((usedAllowance / totalAllowance) * 100) : 0;

  return (
    <div className="space-y-6" dir={direction}>
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-sadat-navy via-slate-900 to-sadat-blue text-white p-6 sm:p-8 shadow-md">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs bg-emerald-500/20 text-emerald-300 font-bold px-3 py-1 rounded-full border border-emerald-500/30">
              {t('cmp_badge', 'بوابة التحقق المؤسسي المعتمد للشركات', 'Authorized Corporate Verification Portal')}
            </span>
            <span className="text-xs text-slate-300 font-mono">
              {t('cmp_reg', 'سجل تجاري:', 'Reg. No:')} {profile?.registrationNumber || t('cmp_ver', 'معتمد', 'Verified')}
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {t('cmp_welcome', 'مرحباً بك،', 'Welcome,')} {profile?.companyName || user?.name}
          </h2>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            {t('cmp_sub', 'التحقق الرقمي الفوري والمباشر من صحة شهادات وبيانات خريجي أكاديمية السادات للعلوم الإدارية', 'Instant digital verification of Sadat Academy graduate certificates and credentials')}
          </p>
        </div>
      </div>

      {/* Institutional Contract Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              hasActiveContract ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
            }`}>
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-sadat-navy">
                  اتفاقية التحقق المؤسسي (Institutional Agreement)
                </h3>
                {hasActiveContract ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                    نشطة وسارية
                  </span>
                ) : contract?.status === 'pending_approval' ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                    قيد المراجعة والاعتماد
                  </span>
                ) : contract?.status === 'suspended' ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                    مجمدة مؤقتاً
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
                    لا يوجد اشتراك تعاقدي
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                تتيح للشركات المعتمدة التحقق الفوري المباشر مع استهلاك الرصيد دون سداد فردي لكل معاملة
              </p>
            </div>
          </div>

          <div>
            <button
              onClick={() => setShowContractModal(true)}
              className="px-4 py-2 bg-sadat-navy hover:bg-sadat-blue text-white text-xs font-bold rounded-xl transition-colors shadow-sm flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{hasActiveContract ? 'طلب توسيع الرصيد / تجديد' : 'طلب اتفاقية تحقق مؤسسي'}</span>
            </button>
          </div>
        </div>

        {/* Contract stats */}
        {hasActiveContract ? (
          <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-slate-400 block mb-0.5">رقم العقد المعتمد:</span>
              <strong className="font-mono text-sadat-navy text-sm font-bold">{contract.contractNumber}</strong>
              <span className="text-[10px] text-slate-500 block mt-1">ساري حتى: {new Date(contract.endDate).toLocaleDateString('ar-EG')}</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-slate-400 block mb-0.5">الرصيد المتبقي المتاح:</span>
              <div className="flex items-baseline gap-1">
                <strong className="text-xl font-black text-emerald-700 font-mono">{remainingAllowance}</strong>
                <span className="text-slate-500">من {totalAllowance} استعلام</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-1.5 mt-2 overflow-hidden">
                <div className="bg-emerald-600 h-full rounded-full" style={{ width: `${100 - usedPct}%` }} />
              </div>
            </div>

            <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200 flex flex-col justify-between">
              <span className="text-emerald-800 font-bold block">ميزة السداد التعاقدي مفعلة:</span>
              <p className="text-[11px] text-emerald-900 leading-relaxed">
                يتم خصم الاستعلامات تلقائياً من رصيدك فور إدخال السيريال بدون انتظار أي بوابات دفع.
              </p>
            </div>
          </div>
        ) : contract?.status === 'pending_approval' ? (
          <div className="pt-4 p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <strong>طلب الاتفاقية قيد المراجعة:</strong> تم تقديم طلب باقة ({contract.requestedQuota} استعلام) بتاريخ {new Date(contract.requestedAt).toLocaleDateString('ar-EG')}. سيتم إشعاركم فور اعتماد مجلس الإدارة.
            </div>
          </div>
        ) : (
          <div className="pt-4 text-xs text-slate-500 flex items-center justify-between">
            <p>
              يتم سداد رسوم التحقق لكل معاملة فردياً (350 ج.م). يمكنك الاشتراك في باقة مؤسسية مخفضة تبدأ من 50 استعلاماً سنوياً.
            </p>
          </div>
        )}
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="إجمالي طلبات التحقق"
          value={history.length}
          subtitle="سجل استعلامات التوظيف"
          icon={Building2}
          variant="primary"
        />
        <StatCard
          title="شهادات مؤكدة ومطابقة"
          value={verifiedCount}
          subtitle="معتمدة رسمياً بسجلات الأكاديمية"
          icon={ShieldCheck}
          variant="success"
        />
        <StatCard
          title="استعلامات بانتظار السداد"
          value={pendingPaymentCount}
          subtitle="معاملات فردية معلقة"
          icon={CreditCard}
          variant={pendingPaymentCount > 0 ? 'warning' : 'slate'}
        />
      </div>

      {/* Quick Action & Recent Verifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Recent Verifications */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <div>
              <h3 className="text-base font-bold text-sadat-navy">آخر طلبات التحقق المنفذة</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                متابعة نتائج تدقيق الشهادات وحالة الدفع الإلكتروني أو الرصيد المؤسسي
              </p>
            </div>
            <Link
              to="/company/history"
              className="text-xs font-bold text-sadat-blue hover:underline flex items-center gap-1"
            >
              <span>عرض السجل الكامل</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>

          {history.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              لم تقم بإجراء أي طلبات تحقق حتى الآن.
            </div>
          ) : (
            <div className="space-y-3">
              {history.slice(0, 5).map((req) => (
                <div
                  key={req._id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-sadat-navy">{req.candidateName}</span>
                      <StatusBadge status={req.verificationStatus} size="sm" />
                      {req.paymentStatus === 'contract_allowance' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                          باقة مؤسسية
                        </span>
                      )}
                    </div>
                    <div className="text-slate-500 flex items-center gap-3">
                      <span>السيريال: <strong className="font-mono text-slate-700">{req.certificateSerialNumber}</strong></span>
                      <span>المرجع: <strong className="font-mono text-slate-600">{req.referenceNumber}</strong></span>
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="text-[11px] text-slate-400 block">
                      {new Date(req.createdAt).toLocaleDateString('ar-EG')}
                    </span>
                    <span className="font-bold text-emerald-800 text-[11px]">
                      {req.paymentStatus === 'contract_allowance'
                        ? 'مخصوم من الرصيد التعاقدي'
                        : req.paymentStatus === 'completed'
                        ? `${req.feeAmount} ج.م (مسدد)`
                        : 'بانتظار السداد'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right 1 Col: Quick Action */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-sadat-navy pb-3 border-b border-slate-100">
            بدء استعلام جديد
          </h3>

          <p className="text-xs text-slate-600 leading-relaxed">
            {hasActiveContract
              ? `يمكنك استخدام رصيد باقتك المؤسسية (${remainingAllowance} متبقي) للتحقق الفوري دون الحاجة لأي سداد مالي منفرد.`
              : 'يمكنك إدخال الرقم التسلسلي للشهادة للتأكد الفوري من صحة ومطابقة المؤهل الأكاديمي بسجلات الأكاديمية.'}
          </p>

          <Link
            to="/company/new-request"
            className="w-full py-3 px-4 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 text-xs"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>{hasActiveContract ? 'استعلام فوري (خصم من الرصيد)' : 'تقديم طلب تحقق من شهادة'}</span>
          </Link>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-500 space-y-1">
            <span className="font-bold text-slate-700 block">ضوابط التحقق المؤسسي:</span>
            <p>كافة الاستعلامات مؤمنة وتخضع لبروتوكول التحقق الأكاديمي دون كشف أي بيانات شخصية خاصة.</p>
          </div>
        </div>
      </div>

      {/* Contract Request Modal */}
      {showContractModal && (
        <Modal
          isOpen={showContractModal}
          onClose={() => setShowContractModal(false)}
          title="طلب اتفاقية تحقق مؤسسي معتمدة (Institutional Contract)"
          description="تخفيضات للباقات السنوية للشركات والجهات التوظيفية المعتمدة"
          maxWidth="md"
        >
          <form onSubmit={handleContractSubmit} className="space-y-4 text-xs">
            {contractSuccessMsg ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl font-bold text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                {contractSuccessMsg}
              </div>
            ) : (
              <>
                <div>
                  <label className="text-slate-700 font-bold block mb-1">اختر الباقة / الرصيد السنوي المطلوب:</label>
                  <select
                    value={requestedQuota}
                    onChange={(e) => {
                      const q = parseInt(e.target.value, 10);
                      setRequestedQuota(q);
                      setPlanName(`باقة التحقق المؤسسي (${q} استعلام)`);
                    }}
                    className="w-full p-2.5 border border-slate-300 rounded-xl bg-slate-50 font-bold text-slate-800"
                  >
                    <option value={25}>باقة البداية: 25 استعلاماً (خصم 40%)</option>
                    <option value={50}>باقة فضية: 50 استعلاماً (خصم 50%)</option>
                    <option value={100}>باقة ذهبية: 100 استعلام (خصم 60%)</option>
                    <option value={250}>باقة الشركات الكبرى: 250 استعلاماً (خصم 70%)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-700 font-bold block mb-1">ملاحظات أو متطلبات خاصة بالتعاقد:</label>
                  <textarea
                    rows={3}
                    value={contractNotes}
                    onChange={(e) => setContractNotes(e.target.value)}
                    placeholder="أدخل أي ملاحظات إدارية، مثل رقم التوكيل أو تفاصيل الإدارة الطالبة..."
                    className="w-full p-2.5 border border-slate-300 rounded-xl resize-none"
                  />
                </div>

                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 space-y-1">
                  <span className="font-bold block">مزايا العقد المؤسسي:</span>
                  <ul className="list-disc list-inside text-[11px] space-y-0.5 text-blue-800">
                    <li>إمكانية التحقق اللحظي دون إجراء دفع فردي لكل موظف.</li>
                    <li>صلاحية العقد تمتد لعام كامل من تاريخ الاعتماد.</li>
                    <li>لوحة متابعة مركزية وتقارير استهلاك فورية.</li>
                  </ul>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowContractModal(false)}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingContract}
                    className="px-6 py-2 bg-sadat-navy hover:bg-sadat-blue text-white font-bold rounded-xl transition-all shadow-sm disabled:opacity-50"
                  >
                    {isSubmittingContract ? 'جاري الإرسال...' : 'إرسال طلب الاتفاقية'}
                  </button>
                </div>
              </>
            )}
          </form>
        </Modal>
      )}
    </div>
  );
};
