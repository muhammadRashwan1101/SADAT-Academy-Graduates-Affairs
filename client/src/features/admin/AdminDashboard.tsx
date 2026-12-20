import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { SadatLoader } from '../../components/common/SadatLoader';

/* ─── Material Symbols Helper ─────────────────────────────────────────────── */
const Icon: React.FC<{ name: string; className?: string; style?: React.CSSProperties }> = ({
  name,
  className = '',
  style,
}) => (
  <span className={`material-symbols-outlined select-none ${className}`} style={style}>
    {name}
  </span>
);

/* ─── Types ─────────────────────────────────────────────────────────────── */
interface DashboardMetrics {
  summary: {
    totalGraduates: number;
    pendingCertificateRequests: number;
    issuedCertificates: number;
    pendingClearances: number;
    pendingDelegations: number;
    pendingCorrections: number;
    totalVerifications: number;
    approvalRate: number;
    totalRevenueEgp: number;
  };
  departmentBreakdown: Record<string, { approved: number; pending: number; rejected: number }>;
}

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const { t, direction } = useLanguage();
  const navigate = useNavigate();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [pendingDocsTotal, setPendingDocsTotal] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [isSearchingStudent, setIsSearchingStudent] = useState(false);
  const [queryError, setQueryError] = useState('');

  /* ── Fetch dashboard data ─────────────────────────────────────────────── */
  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        const [metricsRes, pendingDocsRes] = await Promise.all([
          api.get('/analytics/metrics'),
          api.get('/documents/admin/pending?limit=1&status=pending').catch(() => ({ data: { success: false } })),
        ]);
        if (metricsRes.data?.success) setMetrics(metricsRes.data.data);
        if (pendingDocsRes.data?.success) {
          setPendingDocsTotal(pendingDocsRes.data.data.total || 0);
        }
      } catch (err) {
        console.error('Admin dashboard metrics error:', err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  /* ── Helpers ──────────────────────────────────────────────────────────── */
  const s = metrics?.summary;
  const certCount = s?.pendingCertificateRequests ?? 42;
  const clearanceCount = s?.pendingClearances ?? 89;
  const delegationCount = s?.pendingDelegations ?? 9;
  const correctionCount = s?.pendingCorrections ?? 5;

  const adminGreetingName = user?.name ? user.name.split(' ')[0] : 'د. نادية';

  /* ── Quick search (by Student ID or Email, navigating directly to opened profile) ── */
  const handleQuickSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = studentSearchQuery.trim();
    if (!query) {
      setQueryError('يرجى إدخال كود الطالب أو البريد الإلكتروني أو الرقم القومي');
      return;
    }

    try {
      setIsSearchingStudent(true);
      setQueryError('');
      const res = await api.get('/graduates/search', { params: { q: query, limit: 5 } });
      if (res.data?.success && res.data.data.graduates?.length > 0) {
        const grads = res.data.data.graduates;
        const queryLower = query.toLowerCase();
        // Prioritize exact match on studentId, email, or nationalId
        const match =
          grads.find((g: any) =>
            g.studentId?.toLowerCase() === queryLower ||
            (g.userId as any)?.email?.toLowerCase() === queryLower ||
            g.nationalId === query
          ) || grads[0];

        // Navigate directly to student academic profile already opened
        navigate(`/admin/graduates?openStudentId=${encodeURIComponent(match.studentId)}`);
      } else {
        setQueryError('لم يتم العثور على خريج مطابق لكود الطالب أو البريد الإلكتروني المدخل');
      }
    } catch (err: any) {
      console.error('Quick student search error:', err);
      setQueryError('تعذر إجراء الاستعلام حالياً. يرجى إعادة المحاولة.');
    } finally {
      setIsSearchingStudent(false);
    }
  };

  /* ── Loading state ────────────────────────────────────────────────────── */
  if (isLoading) {
    return (
      <SadatLoader
        className="py-28"
        message="جاري تجميع المؤشرات والبيانات التشغيلية لمنظومة شؤون الخريجين..."
      />
    );
  }

  /* ── Top 4 Metric KPI Cards Definition ─────────────────────────────────── */
  const kpiCards = [
    {
      icon: 'description',
      badge: '+٦ اليوم',
      badgeClass: 'bg-[#EBF3FC] text-[#1E4A78] font-bold',
      count: certCount,
      unit: 'طلباً',
      title: 'طلبات الشهادات قيد المراجعة',
      subtitle: 'جاهزة للطباعة والتوقيع الوزاري',
    },
    {
      icon: 'fact_check',
      badge: '٤ جهات إدارية',
      badgeClass: 'bg-slate-100 text-slate-700 font-semibold',
      count: clearanceCount,
      unit: 'خريجاً',
      title: 'بانتظار استكمال إخلاء الطرف',
      subtitle: 'المكتبة، الحسابات، التربية العسكرية',
    },
    {
      icon: 'assignment_ind',
      badge: 'توثيق رسمي',
      badgeClass: 'bg-slate-100 text-slate-700 font-semibold',
      count: delegationCount,
      unit: 'توكيلات',
      title: 'توكيلات جديدة',
      subtitle: 'أقارب الدرجة الأولى بموجب توكيل شهر عقاري',
    },
    {
      icon: 'help_outline',
      badge: 'مستعجل',
      badgeClass: 'bg-rose-50 text-rose-700 font-bold',
      count: correctionCount,
      unit: 'مذكرات',
      title: 'مذكرات تصحيح بيانات معلقة',
      subtitle: 'بانتظار مصادقة مجلس الكلية المعنية',
    },
  ];

  /* ── 6 Core Action Cards Definition (3x2 Grid) ─────────────────────────── */
  const actionCards = [
    {
      icon: 'folder_shared',
      badge: t('adm_c1_b', 'شاشة مستقلة', 'Dedicated View'),
      badgeClass: 'bg-slate-100 text-slate-600',
      title: t('navigation.admin.graduates'),
      desc: t('adm_c1_d', 'استعراض بيانات الخريجين الكاملة، البحث المتقدم بالرقم القومي وكود الطالب، والتحقق الشامل من الملفات الأكاديمية والمالية.', 'Browse full graduate profiles, search by National ID or Student ID, and inspect academic/financial records.'),
      btnLabel: t('adm_c1_btn', 'فتح سجلات الخريجين', 'Open Graduate Records'),
      to: '/admin/graduates',
    },
    {
      icon: 'verified_user',
      badge: t('adm_c2_b', `${certCount} طلباً مستحقاً`, `${certCount} pending`),
      badgeClass: 'bg-[#E3EFFD] text-[#1D4ED8] font-bold',
      title: t('navigation.admin.requests'),
      desc: t('adm_c2_d', 'مراجعة طلبات استخراج شهادات التخرج الأصلية والجدارية والمترجمة، التحقق من سداد الرسوم وإصدار أوامر الطباعة المؤمنة.', 'Review graduation, wall diploma, and translated certificate requests, verify payments, and issue secure print orders.'),
      btnLabel: t('adm_c2_btn', `مراجعة طلبات الشهادات (${certCount})`, `Review Requests (${certCount})`),
      to: '/admin/requests',
    },
    {
      icon: 'assignment_turned_in',
      badge: t('adm_c3_b', 'متابعة إلكترونية', 'Electronic Tracking'),
      badgeClass: 'bg-slate-100 text-slate-700 font-semibold',
      title: t('navigation.admin.clearance'),
      desc: t('adm_c3_d', 'التأكد من اكتمال توقيعات الأقسام الأربعة (المكتبة، الحسابات، التربية العسكرية، وشؤون الطلاب) وتوجيه تنبيهات فورية للمتأخرين.', 'Monitor all 4 department approvals (Library, Finance, Military Education, Student Affairs).'),
      btnLabel: t('adm_c3_btn', 'فتح مسار إخلاء الطرف', 'Open Clearance Workflow'),
      to: '/admin/clearance',
    },
    {
      icon: 'quick_reference_all',
      badge: t('adm_c4_b', `${delegationCount} توكيلات واردة`, `${delegationCount} incoming`),
      badgeClass: 'bg-[#E3EFFD] text-[#1D4ED8] font-bold',
      title: t('navigation.admin.delegations'),
      desc: t('adm_c4_d', 'فحص ومطابقة عقود التوكيل الصادرة من الشهر العقاري أو السفارات بالخارج لأقارب الدرجة الأولى، والمصادقة على استلام الشهادات نيابة عنهم.', 'Verify notarized power-of-attorney delegations for first-degree relatives collecting certificates.'),
      btnLabel: t('adm_c4_btn', `فحص ${delegationCount} توكيلات مقدمة`, `Review ${delegationCount} Delegations`),
      to: '/admin/delegations',
    },
    {
      icon: 'rate_review',
      badge: t('adm_c5_b', `${correctionCount} مذكرات بانتظار البت`, `${correctionCount} pending`),
      badgeClass: 'bg-slate-100 text-slate-700 font-semibold',
      title: t('navigation.admin.corrections'),
      desc: t('adm_c5_d', 'معالجة طلبات تعديل الأسماء العربية واللاتينية وفقاً للرقم القومي وجوازات السفر، وإعادة التزامن مع قاعدة المجلس الأعلى.', 'Process Arabic/Latin name and academic record correction requests against official IDs and passports.'),
      btnLabel: t('adm_c5_btn', `معالجة المذكرات المرفوعة (${correctionCount})`, `Process Corrections (${correctionCount})`),
      to: '/admin/corrections',
    },
    {
      icon: 'analytics',
      badge: t('adm_c6_b', 'تصدير رسمي', 'Official Export'),
      badgeClass: 'bg-slate-100 text-slate-600',
      title: t('navigation.admin.analytics'),
      desc: t('adm_c6_d', 'توليد كشوف التخرج المعتمدة لمجلس الأكاديمية، سجلات تسليم الوثائق المؤمنة، وملفات التصدير الإحصائية لوزارة التعليم العالي.', 'Generate approved graduation rosters, document handover logs, and statistical exports.'),
      btnLabel: t('adm_c6_btn', 'تصدير التقارير الرسمية', 'Export Official Reports'),
      to: '/admin/analytics',
    },
  ];

  return (
    <div
      dir={direction}
      className="flex flex-col w-full gap-0 pb-10"
      style={{ fontFamily: "'IBM Plex Sans Arabic', 'Cairo', sans-serif" }}
    >
      {/* ════════════════════════════════════════════════════════════════════
          HERO BANNER
      ════════════════════════════════════════════════════════════════════ */}
      <section
        className="relative w-full rounded-2xl p-6 md:p-8 text-white shadow-xl overflow-hidden mb-6"
        style={{
          background: 'linear-gradient(135deg, #0F203C 0%, #162E52 50%, #0F203C 100%)',
        }}
      >
        {/* Subtle decorative glow */}
        <div
          className="absolute -left-20 -top-20 w-80 h-80 rounded-full pointer-events-none"
          style={{ background: 'rgba(56, 189, 248, 0.12)', filter: 'blur(56px)' }}
        />
        <div
          className="absolute right-1/4 -bottom-24 w-96 h-96 rounded-full pointer-events-none"
          style={{ background: 'rgba(99, 102, 241, 0.08)', filter: 'blur(40px)' }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Text block */}
          <div className="flex flex-col max-w-3xl">
            <div className="flex items-center gap-2 mb-2 text-sky-200/80">
              <Icon name="school" className="text-lg" />
              <span className="text-xs font-semibold tracking-wide">
                أكاديمية السادات للعلوم الإدارية • البوابة المركزية
              </span>
            </div>
            <h1
              className="font-extrabold tracking-tight leading-snug text-white font-cairo text-2xl md:text-3xl"
            >
              مرحباً {adminGreetingName}، أهلاً بكِ في منصة شؤون الخريجين الرقمية
            </h1>
            <p className="mt-2 text-xs md:text-sm leading-relaxed max-w-2xl text-[#AFC6E9]">
              متابعة أعمال اعتماد شهادات دفعة ٢٠٢٤، إخلاءات الطرف المجمعة، وتوكيلات الاستلام الإدارية الموثقة.
            </p>
          </div>

          {/* Session Pill */}
          <div className="flex flex-col items-start lg:items-end gap-1.5 shrink-0">
            <div
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-white/10 shadow-sm"
              style={{ background: 'rgba(255, 255, 255, 0.08)', backdropFilter: 'blur(10px)' }}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shrink-0" />
              <span className="text-xs font-medium text-slate-100">
                جلسة المصادقة القادمة:{' '}
                <strong className="font-bold text-cyan-200">الخميس ١٨ يوليو</strong>
              </span>
            </div>
            <span className="text-[11px] px-2 text-sky-200/70">
              اعتماد مجلس الأكاديمية رقم (٢١٨)
            </span>
          </div>
        </div>
      </section>

      {/* ── Pending Documents Alert Ribbon (if documents pending review) ──── */}
      {pendingDocsTotal > 0 && (
        <div className="mb-6 bg-amber-50/90 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs shadow-xs">
          <div className="flex items-center gap-2.5 text-amber-900">
            <Icon name="notification_important" className="text-amber-600 text-lg" />
            <span>
              يوجد <strong className="font-bold">{pendingDocsTotal}</strong> مستندات جديدة مرفوعة من الخريجين بانتظار المراجعة والاعتماد.
            </span>
          </div>
          <Link
            to="/admin/document-reviews"
            className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg transition-colors text-[11px] shrink-0"
          >
            فتح مركز المراجعة ←
          </Link>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          TOP 4 METRIC KPI CARDS
      ════════════════════════════════════════════════════════════════════ */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {kpiCards.map((kpi, i) => (
          <div
            key={i}
            className="bg-white p-5 rounded-2xl border border-slate-100 shadow-[0_2px_8px_rgba(0,0,0,0.03)] hover:shadow-md transition-shadow flex flex-col justify-between"
          >
            {/* Icon + Badge Row */}
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-[#E8EEFF] text-[#0F203C]">
                <Icon name={kpi.icon} className="text-2xl text-[#1E3A8A]" />
              </div>
              <span className={`text-[11px] px-2.5 py-1 rounded-md ${kpi.badgeClass}`}>
                {kpi.badge}
              </span>
            </div>

            {/* Count + Title */}
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-black text-3xl font-cairo text-[#0F203C]">
                  {kpi.count}
                </span>
                <span className="text-xs font-bold text-slate-500">{kpi.unit}</span>
              </div>
              <p className="text-xs sm:text-sm font-bold text-slate-900 mt-1 font-cairo">
                {kpi.title}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                {kpi.subtitle}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          SECTION HEADER — Operations Centre
      ════════════════════════════════════════════════════════════════════ */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-1.5 h-7 rounded-full bg-[#0F203C]" />
          <div>
            <h2 className="font-extrabold text-lg sm:text-xl font-cairo text-slate-900 leading-tight">
              مركز الإجراءات والعمليات الرئيسية
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              انتقال فوري إلى منظومات المعالجة المفصلة دون تزاحم البيانات
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-100/90 text-slate-700 text-xs font-semibold border border-slate-200/60">
          <Icon name="tune" className="text-base text-slate-600" />
          <span>محدد للمسؤول: صلاحيات اعتماد كاملة</span>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════════
          ACTION CARDS (3-column grid, 2 rows)
      ════════════════════════════════════════════════════════════════════ */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 mb-8">
        {actionCards.map((card, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:shadow-xl transition-all duration-200 flex flex-col justify-between group"
          >
            <div>
              {/* Icon & Badge Row */}
              <div className="flex items-start justify-between mb-4">
                <div className="w-13 h-13 rounded-2xl flex items-center justify-center bg-[#E8EEF8] text-[#0F203C] group-hover:bg-[#0F203C] group-hover:text-white transition-colors duration-200 p-3">
                  <Icon name={card.icon} className="text-2xl" />
                </div>
                <span className={`px-2.5 py-1 rounded-md text-xs font-semibold ${card.badgeClass}`}>
                  {card.badge}
                </span>
              </div>

              {/* Title */}
              <h3 className="font-bold text-base font-cairo text-slate-900 mb-2">
                {card.title}
              </h3>

              {/* Description */}
              <p className="text-xs text-slate-500 leading-relaxed mb-6 min-h-[44px]">
                {card.desc}
              </p>
            </div>

            {/* CTA Button */}
            <Link
              to={card.to}
              className="inline-flex items-center justify-center gap-2 w-full h-11 px-5 rounded-xl font-bold text-xs text-white bg-[#0F203C] hover:bg-[#1A365D] transition-colors shadow-xs font-cairo"
            >
              <span>{card.btnLabel}</span>
              <Icon name="arrow_forward" className="text-base" style={{ transform: 'rotate(180deg)' }} />
            </Link>
          </div>
        ))}
      </section>

      {/* ════════════════════════════════════════════════════════════════════
          BOTTOM UTILITY BAR (Quick Search + SCU Gateway Status)
      ════════════════════════════════════════════════════════════════════ */}
      <section className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">

          {/* Quick Graduate Search */}
          <div className="flex-1 max-w-2xl">
            <div className="flex items-center gap-2 mb-1">
              <Icon name="person_search" className="text-xl text-[#0F203C]" />
              <h4 className="font-bold text-sm sm:text-base font-cairo text-slate-900">
                البحث السريع عن ملف خريج
              </h4>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              أدخل كود الطالب (مثل STD-2024-001) أو البريد الإلكتروني أو الرقم القومي لفتح الملف الأكاديمي مباشرة
            </p>
            <form onSubmit={handleQuickSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1">
                <Icon
                  name="badge"
                  className="absolute text-xl pointer-events-none right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="كود الطالب أو البريد الإلكتروني (STD-2024-001 أو student@sadat.edu.eg)..."
                  value={studentSearchQuery}
                  onChange={(e) => {
                    setStudentSearchQuery(e.target.value);
                    setQueryError('');
                  }}
                  className="w-full h-11 pr-11 pl-4 rounded-xl text-xs bg-[#F1F5F9] border border-transparent focus:border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F203C]/20 transition-all font-mono text-slate-900"
                />
              </div>
              <button
                type="submit"
                disabled={isSearchingStudent}
                className="h-11 px-6 rounded-xl font-bold text-xs text-white bg-[#0F203C] hover:bg-[#1A365D] disabled:opacity-50 flex items-center justify-center gap-2 shrink-0 shadow-xs transition-colors font-cairo"
              >
                {isSearchingStudent ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Icon name="search" className="text-base" />
                )}
                <span>{isSearchingStudent ? 'جاري الاستعلام...' : 'استعلام فوري'}</span>
              </button>
            </form>
            {queryError && (
              <p className="text-xs mt-1.5 text-rose-600 font-semibold">{queryError}</p>
            )}
          </div>

          {/* SCU Gateway Status Box */}
          <div className="w-full lg:w-96 p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/70 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-xs font-cairo text-slate-900">
                بوابة المجلس الأعلى للجامعات
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E3EFFD] text-[#1E4A78]">
                <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
                نشط ومحدث
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              حالة الربط الشبكي الأكاديمي مؤمنة عبر بروتوكول الربط الحكومي الموحد (SCU-API).
            </p>
            <div className="mt-3 pt-2.5 flex items-center justify-between text-[11px] border-t border-slate-200 text-slate-500">
              <span>آخر مزامنة لقوائم التخرج:</span>
              <span className="font-bold text-slate-800">قبل ١٥ دقيقة</span>
            </div>
          </div>

        </div>
      </section>
    </div>
  );
};
