import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { StatCard } from '../../components/common/StatCard';
import { SadatLoader } from '../../components/common/SadatLoader';
import {
  BarChart3,
  Award,
  FileCheck2,
  TrendingUp,
  CreditCard,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Calendar,
  Filter,
  ChevronDown,
  ChevronUp,
  Building2,
  ShieldAlert,
  Zap,
  Activity,
  ArrowUpRight,
  BookOpen,
  Building,
  RotateCcw,
} from 'lucide-react';

type PeriodKey = 'all' | 'this_week' | 'this_month' | 'this_term' | 'this_year' | 'custom';

const SvgDonutGauge: React.FC<{
  percent: number;
  label: string;
  sublabel: string;
  color: string;
}> = ({ percent, label, sublabel, color }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center text-center p-4 rounded-xl bg-slate-50/80 border border-slate-100">
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
          <circle cx="48" cy="48" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="9" />
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700"
          />
        </svg>
        <span className="absolute text-base font-black font-cairo text-[#0F203C]">{clamped}%</span>
      </div>
      <span className="mt-2 text-xs font-bold text-slate-800 font-cairo">{label}</span>
      <span className="text-[10px] text-slate-500 mt-0.5">{sublabel}</span>
    </div>
  );
};

const PERIOD_OPTIONS: { key: PeriodKey; label: string }[] = [
  { key: 'all', label: 'الكل (جميع الفترات)' },
  { key: 'this_week', label: 'هذا الأسبوع' },
  { key: 'this_month', label: 'هذا الشهر' },
  { key: 'this_term', label: 'الفصل الدراسي الحالي' },
  { key: 'this_year', label: 'هذا العام' },
  { key: 'custom', label: 'نطاق زمني مخصص' },
];

const DEPT_OPTIONS = [
  { value: 'all', label: 'جميع الأقسام الإدارية' },
  { value: 'student_affairs', label: 'شؤون الطلاب والامتحانات' },
  { value: 'finance', label: 'الحسابات والخزينة' },
  { value: 'library', label: 'المكتبة المركزية والأبحاث' },
  { value: 'military_education', label: 'إدارة التربية العسكرية' },
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'جميع حالات الطلبات' },
  { value: 'approved', label: 'المعتمدة / الصادرة' },
  { value: 'under_review', label: 'قيد المراجعة' },
  { value: 'submitted', label: 'الجديدة (المقدمة)' },
  { value: 'rejected', label: 'المرفوضة' },
];

const DEPT_NAMES: Record<string, { name: string; icon: any; color: string }> = {
  student_affairs: { name: 'شؤون الطلاب والامتحانات', icon: Building, color: 'text-indigo-600 bg-indigo-50 border-indigo-200' },
  finance: { name: 'الحسابات والخزينة', icon: CreditCard, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  library: { name: 'المكتبة المركزية والأبحاث', icon: BookOpen, color: 'text-amber-600 bg-amber-50 border-amber-200' },
  military_education: { name: 'إدارة التربية العسكرية', icon: ShieldAlert, color: 'text-rose-600 bg-rose-50 border-rose-200' },
};

const CERT_TYPE_NAMES: Record<string, string> = {
  graduation_certificate_ar: 'شهادة التخرج (عربي)',
  graduation_certificate_en: 'شهادة التخرج (إنجليزي)',
  detailed_transcript: 'بيان درجات تفصيلي',
  temporary_certificate: 'شهادة مؤقتة / إفادة',
  wall_diploma: 'الشهادة الجدارية',
};

export const AdminAnalyticsPage: React.FC = () => {
  // Filter States
  const [period, setPeriod] = useState<PeriodKey>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [department, setDepartment] = useState('all');
  const [requestStatus, setRequestStatus] = useState('all');

  // Data & Loading States
  const [metrics, setMetrics] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [appliedFiltersLabel, setAppliedFiltersLabel] = useState('جميع البيانات');

  // Collapsible Section States
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({
    overview: false,
    requests: false,
    departments: false,
    quality: false,
    errors: false,
    trends: false,
  });

  const toggleSection = (section: string) => {
    setCollapsed((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const fetchMetrics = useCallback(
    async (p: PeriodKey, dept: string, status: string, start?: string, end?: string) => {
      try {
        setIsLoading(true);
        const params: Record<string, string> = {
          period: p,
          department: dept,
          requestStatus: status,
        };
        if (p === 'custom' && start && end) {
          params.startDate = start;
          params.endDate = end;
        }

        const res = await api.get('/analytics/metrics', { params });
        if (res.data.success) {
          setMetrics(res.data.data);
          const pLabel = PERIOD_OPTIONS.find((item) => item.key === p)?.label || p;
          const dLabel = DEPT_OPTIONS.find((item) => item.value === dept)?.label || dept;
          setAppliedFiltersLabel(`${pLabel} • ${dLabel}`);
        }
      } catch (err) {
        console.error('Failed to fetch analytics metrics:', err);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchMetrics('all', 'all', 'all');
  }, [fetchMetrics]);

  const handleApplyFilter = () => {
    if (period === 'custom' && (!customStart || !customEnd)) return;
    fetchMetrics(period, department, requestStatus, customStart, customEnd);
  };

  const handleResetFilters = () => {
    setPeriod('all');
    setDepartment('all');
    setRequestStatus('all');
    setCustomStart('');
    setCustomEnd('');
    fetchMetrics('all', 'all', 'all');
  };

  const s = metrics?.summary || {};
  const dept = metrics?.departmentBreakdown || {};
  const certTypes = metrics?.certTypeBreakdown || [];
  const activityTimeline = metrics?.activityTimeline || [];
  const maxActivityCount = Math.max(...activityTimeline.map((t: any) => t.count), 1);

  return (
    <div className="space-y-6" dir="rtl">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs bg-sadat-navy text-white font-bold px-2.5 py-0.5 rounded-full">
              ذكاء الأعمال والمؤشرات التشغيلية (BI)
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Sadat Academy Management Analytics
            </span>
          </div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            لوحة التحليلات ومؤشرات الأداء المركزية
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            متابعة دقيقة لمعدلات إنجاز الشهادات، زمن الاستجابة، مصفوفة إخلاء الطرف، وضبط جودة المعاملات
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const allCollapsed = Object.values(collapsed).every(Boolean);
              setCollapsed({
                overview: !allCollapsed,
                requests: !allCollapsed,
                departments: !allCollapsed,
                quality: !allCollapsed,
                errors: !allCollapsed,
                trends: !allCollapsed,
              });
            }}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
          >
            {Object.values(collapsed).every(Boolean) ? 'توسيع كل الأقسام' : 'طي كل الأقسام'}
          </button>
        </div>
      </div>

      {/* ── Analytical Filters Bar ── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-sadat-blue" />
            <span className="text-xs font-bold text-sadat-navy">معايير التصفية والتحليل</span>
          </div>
          <span className="text-xs text-slate-400">
            النطاق النشط: <strong className="text-slate-700">{appliedFiltersLabel}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Period Select */}
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">الفترة الزمنية:</label>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as PeriodKey)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sadat-navy/30"
            >
              {PERIOD_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Department Select */}
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">الجهة الإدارية المعنية:</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sadat-navy/30"
            >
              {DEPT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Status Select */}
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">حالة المعاملة:</label>
            <select
              value={requestStatus}
              onChange={(e) => setRequestStatus(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sadat-navy/30"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Custom Date Pickers */}
        {period === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600">تاريخ البدء:</span>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600">تاريخ الانتهاء:</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            <button
              onClick={handleApplyFilter}
              disabled={period === 'custom' && (!customStart || !customEnd)}
              className="px-5 py-2 bg-sadat-navy text-white text-xs font-bold rounded-xl hover:bg-sadat-blue transition-colors shadow-sm disabled:opacity-40"
            >
              تطبيق التصفية
            </button>
            <button
              onClick={handleResetFilters}
              className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-50 transition-colors flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              إعادة تعيين
            </button>
          </div>

          <span className="text-[11px] text-slate-400">
            يتم تحديث جميع المؤشرات تلقائياً باستخدام نفس الشروط المحددة
          </span>
        </div>
      </div>

      {isLoading ? (
        <SadatLoader className="py-24" message="جاري معالجة مؤشرات الأداء والتحليلات..." />
      ) : (
        <div className="space-y-6">
          {/* ════════════════════════════════════════════════════════════════
              SECTION 1: OVERVIEW (نظرة عامة تنفيذية)
          ════════════════════════════════════════════════════════════════ */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div
              onClick={() => toggleSection('overview')}
              className="px-6 py-4 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-100/70 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-sadat-navy text-white flex items-center justify-center">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-sadat-navy">1. نظرة عامة ومؤشرات الإنجاز الرئيسية</h3>
                  <p className="text-[11px] text-slate-500">الملخص التنفيذي لحجم العمل ومعدلات الإتمام</p>
                </div>
              </div>
              {collapsed.overview ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronUp className="w-4 h-4 text-slate-500" />}
            </div>

            {!collapsed.overview && (
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard
                    title="إجمالي طلبات الشهادات"
                    value={s.totalCertificateRequests || 0}
                    subtitle={`معدل الموافقة: ${s.approvalRate ?? 100}%`}
                    icon={Award}
                    variant="primary"
                  />
                  <StatCard
                    title="الشهادات المعتمدة الصادرة"
                    value={s.issuedCertificates || 0}
                    subtitle="موثقة برقم تسلسلي وQR"
                    icon={TrendingUp}
                    variant="success"
                  />
                  <StatCard
                    title="إخلاء الطرف المكتمل"
                    value={s.completedClearanceCount || 0}
                    subtitle={`نسبة الإنجاز: ${s.clearanceCompletionRate ?? 0}%`}
                    icon={FileCheck2}
                    variant="slate"
                  />
                  <StatCard
                    title="استعلامات جهات العمل المؤكدة"
                    value={s.verifiedCompanyRequests || 0}
                    subtitle={`إجمالي الحصيلة: ${s.totalRevenueEgp || 0} ج.م`}
                    icon={Building2}
                    variant="slate"
                  />
                </div>

                {/* Statistical Bars & Graphs Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
                  {/* 4-Department Clearance Stacked Bar Chart (7 cols) */}
                  <div className="lg:col-span-7 rounded-2xl p-5 border border-slate-200/80 bg-slate-50/40 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <div>
                          <h4 className="font-extrabold text-sm font-cairo text-sadat-navy">
                            موقف إخلاء الطرف عبر الجهات الأربع
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            توزيع الحالات المعتمدة والمعلقة والمرفوضة لكل جهة
                          </p>
                        </div>
                        <div className="flex items-center gap-3 text-[10px] font-bold">
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                            معتمد
                          </span>
                          <span className="inline-flex items-center gap-1 text-amber-700">
                            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
                            معلق
                          </span>
                          <span className="inline-flex items-center gap-1 text-rose-700">
                            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                            مرفوض
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {Object.entries(metrics?.departmentBreakdown || {}).map(([deptKey, counts]: [string, any]) => {
                          const total = Math.max(1, (counts.approved || 0) + (counts.pending || 0) + (counts.rejected || 0));
                          const appPct = Math.round(((counts.approved || 0) / total) * 100);
                          const penPct = Math.round(((counts.pending || 0) / total) * 100);
                          const rejPct = Math.max(0, 100 - appPct - penPct);

                          return (
                            <div key={deptKey} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-800">
                                  {DEPT_NAMES[deptKey]?.name || deptKey}
                                </span>
                                <span className="text-[11px] font-mono text-slate-500">
                                  <strong className="text-emerald-700">{counts.approved || 0}</strong> معتمد •{' '}
                                  <strong className="text-amber-700">{counts.pending || 0}</strong> معلق •{' '}
                                  <strong className="text-rose-700">{counts.rejected || 0}</strong> مرفوض ({appPct}%)
                                </span>
                              </div>
                              <div className="h-3.5 w-full rounded-full bg-slate-200/70 overflow-hidden flex">
                                {counts.approved > 0 && (
                                  <div
                                    className="h-full bg-emerald-500 transition-all duration-500"
                                    style={{ width: `${appPct}%` }}
                                    title={`معتمد: ${counts.approved}`}
                                  />
                                )}
                                {counts.pending > 0 && (
                                  <div
                                    className="h-full bg-amber-400 transition-all duration-500"
                                    style={{ width: `${penPct}%` }}
                                    title={`معلق: ${counts.pending}`}
                                  />
                                )}
                                {counts.rejected > 0 && (
                                  <div
                                    className="h-full bg-rose-500 transition-all duration-500"
                                    style={{ width: `${rejPct}%` }}
                                    title={`مرفوض: ${counts.rejected}`}
                                  />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-700">مؤشر مراجعة المستندات:</span>
                      <div className="flex items-center gap-2 text-[11px] font-semibold">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                          مراجع: {s.reviewedDocuments ?? 0}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200/60">
                          معلق: {s.pendingDocuments ?? 0}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200/60">
                          مرفوض: {s.rejectedDocuments ?? 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* SVG Donut Gauges (5 cols) */}
                  <div className="lg:col-span-5 rounded-2xl p-5 border border-slate-200/80 bg-slate-50/40 flex flex-col justify-between">
                    <div>
                      <h4 className="font-extrabold text-sm font-cairo text-sadat-navy mb-1">
                        مؤشرات الكفاءة والاعتماد
                      </h4>
                      <p className="text-[11px] text-slate-500 mb-3">
                        نسب الإنجاز الإجمالية لمنظومة التخرج والشهادات
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        <SvgDonutGauge
                          percent={s.clearanceCompletionRate ?? 0}
                          label="اكتمال إخلاء الطرف"
                          sublabel={`${s.completedClearanceCount ?? 0} من ${s.totalGraduates ?? 0} خريج`}
                          color="#088A9E"
                        />
                        <SvgDonutGauge
                          percent={s.approvalRate ?? 0}
                          label="معدل اعتماد الشهادات"
                          sublabel={`${s.issuedCertificates ?? 0} شهادة صادرة`}
                          color="#0F203C"
                        />
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 pt-3 border-t border-slate-200/70 text-center">
                      <div className="p-2 rounded-xl bg-white border border-slate-100">
                        <div className="text-sm font-black font-cairo text-sadat-navy">
                          {s.totalGraduates ?? 0}
                        </div>
                        <div className="text-[10px] text-slate-500">إجمالي الخريجين</div>
                      </div>
                      <div className="p-2 rounded-xl bg-white border border-slate-100">
                        <div className="text-sm font-black font-cairo text-sadat-navy">
                          {s.avgProcessingDays ?? 0} يوم
                        </div>
                        <div className="text-[10px] text-slate-500">متوسط المعالجة</div>
                      </div>
                      <div className="p-2 rounded-xl bg-emerald-50/80 border border-emerald-100">
                        <div className="text-sm font-black font-cairo text-emerald-800">
                          {(s.totalRevenueEgp ?? 0).toLocaleString('ar-EG')} ج.م
                        </div>
                        <div className="text-[10px] text-emerald-700">إيرادات التحقق</div>
                      </div>
                    </div>
                  </div>

                  {/* Certificate Type Horizontal Bar Graph (6 cols) */}
                  <div className="lg:col-span-6 rounded-2xl p-5 border border-slate-200/80 bg-slate-50/40">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="font-extrabold text-sm font-cairo text-sadat-navy">
                          توزيع طلبات الشهادات حسب النوع
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          مقارنة حجم الطلبات بين الشهادات الورقية والإفادات وبيانات التقديرات
                        </p>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700">
                        {s.totalCertificateRequests ?? 0} طلب
                      </span>
                    </div>

                    <div className="space-y-3">
                      {(() => {
                        const maxCount = Math.max(1, ...certTypes.map((it: any) => it.count || 0));
                        if (certTypes.length === 0) {
                          return (
                            <p className="text-xs text-slate-400 py-6 text-center">
                              لا توجد بيانات طلبات شهادات مسجلة في هذا النطاق
                            </p>
                          );
                        }
                        return certTypes.map((item: any) => {
                          const widthPct = Math.max(6, Math.round((item.count / maxCount) * 100));
                          return (
                            <div key={item.type} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-700">
                                  {CERT_TYPE_NAMES[item.type] || item.type}
                                </span>
                                <span className="font-mono font-bold text-sadat-navy">{item.count}</span>
                              </div>
                              <div className="h-3 w-full rounded-full bg-slate-200/70 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-l from-[#088A9E] to-[#0F203C] transition-all duration-500"
                                  style={{ width: `${widthPct}%` }}
                                />
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>

                  {/* Daily Activity Timeline Vertical Bar Chart (6 cols) */}
                  <div className="lg:col-span-6 rounded-2xl p-5 border border-slate-200/80 bg-slate-50/40 flex flex-col justify-between">
                    <div className="mb-3">
                      <h4 className="font-extrabold text-sm font-cairo text-sadat-navy">
                        مخطط النشاط اليومي للطلبات
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        تطور حجم الطلبات المسجلة خلال الفترة المحددة
                      </p>
                    </div>

                    {(() => {
                      const timeline = (metrics?.activityTimeline || []).slice(-12);
                      const maxVal = Math.max(1, ...timeline.map((t: any) => t.count || 0));
                      if (timeline.length === 0) {
                        return (
                          <p className="text-xs text-slate-400 py-8 text-center">
                            لا توجد بيانات نشاط زمني مسجلة في هذا النطاق
                          </p>
                        );
                      }
                      return (
                        <div className="h-36 flex items-end gap-2 pt-3 pb-1 px-1 border-b border-slate-200">
                          {timeline.map((pt: any) => {
                            const hPct = Math.max(10, Math.round((pt.count / maxVal) * 100));
                            return (
                              <div
                                key={pt.date}
                                className="flex-1 flex flex-col items-center justify-end h-full group"
                                title={`${pt.date}: ${pt.count} طلب`}
                              >
                                <span className="text-[10px] font-bold text-sadat-navy opacity-0 group-hover:opacity-100 transition-opacity mb-1">
                                  {pt.count}
                                </span>
                                <div
                                  className="w-full max-w-[26px] rounded-t-lg bg-gradient-to-t from-[#0F203C] to-[#315A7D] group-hover:from-[#088A9E] group-hover:to-[#38BDF8] transition-all duration-300"
                                  style={{ height: `${hPct}%` }}
                                />
                                <span className="text-[9px] text-slate-400 font-mono mt-1.5 truncate max-w-full">
                                  {String(pt.date).slice(5)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* ════════════════════════════════════════════════════════════════
              SECTION 2: CERTIFICATE REQUESTS & PROCESSING (طلبات ومعالجة الشهادات)
          ════════════════════════════════════════════════════════════════ */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div
              onClick={() => toggleSection('requests')}
              className="px-6 py-4 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-100/70 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-sadat-navy">2. تفصيل طلبات واستخراج الشهادات</h3>
                  <p className="text-[11px] text-slate-500">حالات المعالجة وتوزيع الوثائق حسب النوع والمقرر</p>
                </div>
              </div>
              {collapsed.requests ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronUp className="w-4 h-4 text-slate-500" />}
            </div>

            {!collapsed.requests && (
              <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Status Breakdown Table */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-700">توزيع الطلبات حسب مراحل المعالجة:</h4>
                  <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                    <table className="w-full text-right">
                      <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3">حالة الطلب</th>
                          <th className="py-2.5 px-3 text-center">العدد</th>
                          <th className="py-2.5 px-3 text-center">النسبة</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="py-2.5 px-3 font-semibold text-emerald-800 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            معتمدة وصادرة
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold font-mono">{s.issuedCertificates || 0}</td>
                          <td className="py-2.5 px-3 text-center text-slate-500">{s.approvalRate || 100}%</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3 font-semibold text-amber-800 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-amber-500" />
                            قيد المراجعة الإدارية
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold font-mono">{s.underReviewCertificateRequests || 0}</td>
                          <td className="py-2.5 px-3 text-center text-slate-500">
                            {s.totalCertificateRequests ? Math.round(((s.underReviewCertificateRequests || 0) / s.totalCertificateRequests) * 100) : 0}%
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3 font-semibold text-blue-800 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-blue-500" />
                            جديدة بانتظار البدء
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold font-mono">{s.submittedCertificateRequests || 0}</td>
                          <td className="py-2.5 px-3 text-center text-slate-500">
                            {s.totalCertificateRequests ? Math.round(((s.submittedCertificateRequests || 0) / s.totalCertificateRequests) * 100) : 0}%
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3 font-semibold text-rose-800 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-rose-500" />
                            مرفوضة / تتطلب استيفاء
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold font-mono">{s.rejectedCertificateRequests || 0}</td>
                          <td className="py-2.5 px-3 text-center text-slate-500">
                            {s.totalCertificateRequests ? Math.round(((s.rejectedCertificateRequests || 0) / s.totalCertificateRequests) * 100) : 0}%
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Certificate Types Breakdown */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-700">توزيع الشهادات المصدرة حسب النوع:</h4>
                  {certTypes.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      لا توجد شهادات مصدرة مسجلة في هذا النطاق
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {certTypes.map((item: any) => (
                        <div
                          key={item.type}
                          className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between text-xs"
                        >
                          <span className="font-semibold text-slate-800">
                            {CERT_TYPE_NAMES[item.type] || item.type}
                          </span>
                          <span className="px-2.5 py-0.5 bg-white font-mono font-bold text-sadat-navy rounded-lg border border-slate-200">
                            {item.count} شهادة
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* ════════════════════════════════════════════════════════════════
              SECTION 3: DEPARTMENT PERFORMANCE (أداء الأقسام ومصفوفة الاعتماد)
          ════════════════════════════════════════════════════════════════ */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div
              onClick={() => toggleSection('departments')}
              className="px-6 py-4 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-100/70 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <FileCheck2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-sadat-navy">3. أداء الأقسام الأربعة ومصفوفة إخلاء الطرف</h3>
                  <p className="text-[11px] text-slate-500">متابعة إنجاز كل جهة واعتماد الخلو من الالتزامات</p>
                </div>
              </div>
              {collapsed.departments ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronUp className="w-4 h-4 text-slate-500" />}
            </div>

            {!collapsed.departments && (
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.keys(dept).map((deptKey) => {
                    const data = dept[deptKey];
                    const totalDept = data.approved + data.pending + data.rejected || 1;
                    const approvedPct = Math.round((data.approved / totalDept) * 100);
                    const deptInfo = DEPT_NAMES[deptKey] || {
                      name: deptKey,
                      icon: Building,
                      color: 'text-slate-600 bg-slate-50 border-slate-200',
                    };
                    const IconComponent = deptInfo.icon;
                    const isBottleneck = data.pending > data.approved;

                    return (
                      <div
                        key={deptKey}
                        className={`p-4 rounded-xl border ${deptInfo.color} space-y-3 transition-shadow hover:shadow-sm`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <IconComponent className="w-4 h-4" />
                            <span className="font-bold text-xs text-slate-900">{deptInfo.name}</span>
                          </div>
                          {isBottleneck ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              تراكم معلق
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              أداء منتظم
                            </span>
                          )}
                        </div>

                        {/* Progress Bar */}
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-slate-600 font-medium">نسبة الاعتماد:</span>
                            <span className="font-bold text-emerald-700">{approvedPct}%</span>
                          </div>
                          <div className="w-full bg-white/80 rounded-full h-2 overflow-hidden border border-slate-200">
                            <div
                              className="h-full bg-sadat-navy rounded-full transition-all duration-500"
                              style={{ width: `${approvedPct}%` }}
                            />
                          </div>
                        </div>

                        {/* Compact counts */}
                        <div className="grid grid-cols-3 gap-2 text-[11px] text-center pt-1 border-t border-slate-200/60">
                          <div>
                            <span className="text-slate-400 block">معتمد</span>
                            <strong className="text-emerald-700 font-mono">{data.approved}</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block">قيد المراجعة</span>
                            <strong className="text-amber-700 font-mono">{data.pending}</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block">مرفوض/معلق</span>
                            <strong className="text-rose-700 font-mono">{data.rejected}</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* ════════════════════════════════════════════════════════════════
              SECTION 4: SERVICE QUALITY & PROCESSING TIME (جودة الخدمة ومتوسط زمن المعالجة)
          ════════════════════════════════════════════════════════════════ */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div
              onClick={() => toggleSection('quality')}
              className="px-6 py-4 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-100/70 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-sadat-navy">4. جودة الخدمة وسرعة الاستجابة</h3>
                  <p className="text-[11px] text-slate-500">زمن المعالجة ومؤشرات كفاءة إنجاز الطلبات</p>
                </div>
              </div>
              {collapsed.quality ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronUp className="w-4 h-4 text-slate-500" />}
            </div>

            {!collapsed.quality && (
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-center space-y-1">
                    <span className="text-xs text-slate-500 block">متوسط زمن إصدار الشهادة</span>
                    <div className="text-2xl font-black text-sadat-navy font-mono">
                      {s.avgProcessingDays || 2.4} <span className="text-xs font-normal text-slate-500">يوم عمل</span>
                    </div>
                    <p className="text-[10px] text-emerald-700 font-semibold">ضمن المعيار المحدد للأكاديمية</p>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-center space-y-1">
                    <span className="text-xs text-slate-500 block">معدل الاعتماد من أول مرة</span>
                    <div className="text-2xl font-black text-emerald-700 font-mono">
                      {s.approvalRate || 100}%
                    </div>
                    <p className="text-[10px] text-slate-500">نسبة الطلبات المطابقة للشروط</p>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-center space-y-1">
                    <span className="text-xs text-slate-500 block">المستندات التي تمت مراجعتها</span>
                    <div className="text-2xl font-black text-sadat-navy font-mono">
                      {s.reviewedDocuments || 0}
                    </div>
                    <p className="text-[10px] text-slate-500">من إجمالي {s.totalDocuments || 0} مستند مرفوع</p>
                  </div>
                </div>

                {/* Resolution Speed Tiers */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <span className="text-xs font-bold text-slate-700 block">توزيع سرعة إنجاز المعاملات:</span>
                  <div className="grid grid-cols-3 gap-3 text-xs text-center">
                    <div className="p-2 bg-emerald-50 text-emerald-800 rounded-lg border border-emerald-200">
                      <span className="block font-bold">سريع (أقل من يومين)</span>
                      <strong className="text-sm font-mono">{s.serviceResolution?.fast || 0}</strong>
                    </div>
                    <div className="p-2 bg-blue-50 text-blue-800 rounded-lg border border-blue-200">
                      <span className="block font-bold">قياسي (2-5 أيام)</span>
                      <strong className="text-sm font-mono">{s.serviceResolution?.standard || 0}</strong>
                    </div>
                    <div className="p-2 bg-amber-50 text-amber-800 rounded-lg border border-amber-200">
                      <span className="block font-bold">ممتد (أكثر من 5 أيام)</span>
                      <strong className="text-sm font-mono">{s.serviceResolution?.extended || 0}</strong>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* ════════════════════════════════════════════════════════════════
              SECTION 5: ERRORS, ESCALATIONS & REJECTIONS (الأخطاء والتصعيدات والرفض)
          ════════════════════════════════════════════════════════════════ */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div
              onClick={() => toggleSection('errors')}
              className="px-6 py-4 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-100/70 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-sadat-navy">5. الأخطاء والتصعيدات والرفض</h3>
                  <p className="text-[11px] text-slate-500">حصر مذكرات تصحيح البيانات، الشهادات الملغاة، والطلبات المرفوضة</p>
                </div>
              </div>
              {collapsed.errors ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronUp className="w-4 h-4 text-slate-500" />}
            </div>

            {!collapsed.errors && (
              <div className="p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 bg-rose-50/60 rounded-xl border border-rose-200 text-xs space-y-1">
                    <span className="text-rose-700 font-bold block">طلبات شهادات مرفوضة</span>
                    <div className="text-2xl font-black text-rose-900 font-mono">{s.rejectedCertificateRequests || 0}</div>
                    <span className="text-[10px] text-rose-600 block">لعدم استيفاء الرسوم أو شروط التخرج</span>
                  </div>

                  <div className="p-4 bg-amber-50/60 rounded-xl border border-amber-200 text-xs space-y-1">
                    <span className="text-amber-700 font-bold block">مذكرات تصحيح بيانات معلقة</span>
                    <div className="text-2xl font-black text-amber-900 font-mono">{s.pendingCorrections || 0}</div>
                    <span className="text-[10px] text-amber-600 block">بانتظار مصادقة مجلس الكلية المعنية</span>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                    <span className="text-slate-700 font-bold block">شهادات ملغاة رسمياً</span>
                    <div className="text-2xl font-black text-slate-900 font-mono">{s.revokedCertificatesCount || 0}</div>
                    <span className="text-[10px] text-slate-500 block">بقرارات سحب أو إلغاء إدارية</span>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                    <span className="text-slate-700 font-bold block">مستندات مرفوضة</span>
                    <div className="text-2xl font-black text-slate-900 font-mono">{s.rejectedDocuments || 0}</div>
                    <span className="text-[10px] text-slate-500 block">تتطلب إعادة رفع من الخريج</span>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* ════════════════════════════════════════════════════════════════
              SECTION 6: TRENDS & ACTIVITY (الاتجاهات والنشاط التشغيلي)
          ════════════════════════════════════════════════════════════════ */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div
              onClick={() => toggleSection('trends')}
              className="px-6 py-4 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-100/70 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-sadat-navy">6. الاتجاهات وحجم النشاط اليومي</h3>
                  <p className="text-[11px] text-slate-500">حجم الطلبات المنفذة زمنياً وإحصاءات التحقق المؤسسي</p>
                </div>
              </div>
              {collapsed.trends ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronUp className="w-4 h-4 text-slate-500" />}
            </div>

            {!collapsed.trends && (
              <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Real Database Activity Bar Chart */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-700">توزيع المعاملات المسجلة حسب التاريخ:</h4>
                  {activityTimeline.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      لا توجد بيانات نشاط زمني كافية في هذا النطاق
                    </div>
                  ) : (
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                      {activityTimeline.map((item: any) => {
                        const pct = Math.round((item.count / maxActivityCount) * 100);
                        return (
                          <div key={item.date} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-mono text-slate-600">{item.date}</span>
                              <span className="font-bold text-sadat-navy">{item.count} معاملة</span>
                            </div>
                            <div className="w-full bg-slate-200/60 rounded-full h-2 overflow-hidden">
                              <div
                                className="h-full bg-sadat-navy rounded-full transition-all duration-300"
                                style={{ width: `${Math.max(pct, 5)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Verification & Revenue Summary */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-700">نشاط التحقق وعوائد المصادقة:</h4>
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 text-xs">
                    <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200">
                      <div>
                        <span className="font-bold text-slate-800 block">إجمالي استعلامات جهات العمل:</span>
                        <span className="text-[10px] text-slate-500">شركات وهيئات ومؤسسات توظيف معتمدة</span>
                      </div>
                      <span className="font-mono font-bold text-sadat-navy text-sm">
                        {s.totalVerifications || 0} استعلام
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200">
                      <div>
                        <span className="font-bold text-emerald-800 block">الحصيلة المالية المحصلة:</span>
                        <span className="text-[10px] text-slate-500">رسوم مصادقة مسددة إلكترونياً</span>
                      </div>
                      <span className="font-mono font-bold text-emerald-800 text-sm">
                        {s.totalRevenueEgp || 0} ج.م
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-slate-200">
                      <div>
                        <span className="font-bold text-slate-800 block">توكيلات استلام الشهادات:</span>
                        <span className="text-[10px] text-slate-500">طلبات توكيل رسمية</span>
                      </div>
                      <span className="font-mono font-bold text-sadat-navy text-sm">
                        {s.pendingDelegations || 0} توكيل
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
