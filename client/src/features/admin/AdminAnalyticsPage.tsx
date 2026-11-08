import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { StatCard } from '../../components/common/StatCard';
import {
  BarChart3,
  Users,
  Award,
  FileCheck2,
  Building2,
  TrendingUp,
  CreditCard,
  Clock,
} from 'lucide-react';

export const AdminAnalyticsPage: React.FC = () => {
  const [metrics, setMetrics] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        setIsLoading(true);
        const res = await api.get('/analytics/metrics');
        if (res.data.success) {
          setMetrics(res.data.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMetrics();
  }, []);

  if (isLoading) {
    return (
      <div className="py-20 text-center">
        <div className="animate-spin w-10 h-10 border-4 border-sadat-navy border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-sm text-slate-500 font-medium">جاري معالجة المؤشرات الإحصائية العامة...</p>
      </div>
    );
  }

  const summary = metrics?.summary || {};
  const dept = metrics?.departmentBreakdown || {};
  const certTypes = metrics?.certTypeBreakdown || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            التقارير والمؤشرات العامة لمنظومة الخريجين
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            إحصاءات حية مستخرجة مباشرة من قواعد بيانات الأكاديمية توضح حجم العمل ومعدلات الإنجاز
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="إجمالي طلبات الشهادات"
          value={summary.totalCertificateRequests || 0}
          subtitle={`معدل الموافقة: ${summary.approvalRate || 100}%`}
          icon={Award}
          variant="primary"
        />
        <StatCard
          title="الشهادات الصادرة رسمياً"
          value={summary.issuedCertificates || 0}
          subtitle="معتمدة برقم تسلسلي وQR"
          icon={TrendingUp}
          variant="success"
        />
        <StatCard
          title="إخلاء الطرف المكتمل"
          value={summary.completedClearanceCount || 0}
          subtitle={`قيد الإجراء: ${summary.inProgressClearanceCount || 0}`}
          icon={FileCheck2}
          variant="slate"
        />
        <StatCard
          title="حصيلة رسوم التحقق للشركات"
          value={`${summary.totalRevenueEgp || 0} ج.م`}
          subtitle={`${summary.verifiedCompanyRequests || 0} تحقق ناجز ومسدد`}
          icon={CreditCard}
          variant="slate"
        />
      </div>

      {/* 2-Col Analytics Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Clearance Turnaround by Department */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-sadat-navy pb-3 border-b border-slate-100 flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-sadat-blue" />
            <span>معدل إنجاز مصفوفة إخلاء الطرف حسب الجهة</span>
          </h3>

          <div className="space-y-4 text-xs">
            {Object.keys(dept).map((deptKey) => {
              const data = dept[deptKey];
              const totalDept = data.approved + data.pending + data.rejected || 1;
              const approvedPct = Math.round((data.approved / totalDept) * 100);

              let deptName = deptKey;
              if (deptKey === 'student_affairs') deptName = 'شؤون الطلاب والامتحانات';
              else if (deptKey === 'finance') deptName = 'الحسابات والخزينة';
              else if (deptKey === 'library') deptName = 'المكتبة المركزية والأبحاث';
              else if (deptKey === 'military_education') deptName = 'إدارة التربية العسكرية';

              return (
                <div key={deptKey} className="space-y-1.5">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-slate-800">{deptName}</span>
                    <span className="text-emerald-700">{approvedPct}% معتمد ({data.approved}/{totalDept})</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="h-full bg-sadat-navy rounded-full transition-all duration-500"
                      style={{ width: `${approvedPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>قيد المراجعة: {data.pending}</span>
                    <span>معلق أو مرفوض: {data.rejected}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Certificate Types Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-sadat-navy pb-3 border-b border-slate-100 flex items-center gap-2">
            <Award className="w-5 h-5 text-sadat-blue" />
            <span>توزيع الشهادات المصدرة حسب النوع</span>
          </h3>

          {certTypes.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">لا توجد بيانات كافية بعد.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {certTypes.map((item: any) => {
                let label = item.type;
                if (item.type === 'graduation_certificate_ar') label = 'شهادة التخرج (عربي)';
                else if (item.type === 'graduation_certificate_en') label = 'شهادة التخرج (إنجليزي)';
                else if (item.type === 'detailed_transcript') label = 'بيان درجات تفصيلي';
                else if (item.type === 'temporary_certificate') label = 'شهادة مؤقتة / إفادة';
                else if (item.type === 'wall_diploma') label = 'الشهادة الجدارية';

                return (
                  <div
                    key={item.type}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 flex items-center justify-between"
                  >
                    <span className="font-bold text-slate-800">{label}</span>
                    <span className="px-3 py-1 bg-white font-mono font-bold text-sadat-navy rounded-lg border border-slate-200">
                      {item.count} شهادة
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
