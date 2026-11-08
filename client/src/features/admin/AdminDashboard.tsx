import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  Users,
  FileText,
  FileCheck2,
  Award,
  Building2,
  FileEdit,
  Clock,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Building,
  CreditCard,
  BookOpen,
  ShieldAlert,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<any>(null);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        const [metricsRes, requestsRes] = await Promise.all([
          api.get('/analytics/metrics'),
          api.get('/certificates/admin/requests?status=submitted&limit=5'),
        ]);

        if (metricsRes.data.success) {
          setMetrics(metricsRes.data.data);
        }
        if (requestsRes.data.success) {
          setPendingRequests(requestsRes.data.data.requests);
        }
      } catch (err) {
        console.error('Failed to load admin dashboard data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  if (isLoading) {
    return (
      <div className="py-20 text-center">
        <div className="animate-spin w-10 h-10 border-4 border-sadat-navy border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-sm text-slate-500 font-medium">جاري تجميع المؤشرات والبيانات التشغيلية...</p>
      </div>
    );
  }

  const summary = metrics?.summary || {};
  const dept = metrics?.departmentBreakdown || {};

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs bg-sadat-navy text-white font-bold px-2.5 py-0.5 rounded-full">
              لوحة العمليات المركزية
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Sadat Academy Management Directorate
            </span>
          </div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            مركز العمليات وإدارة شؤون الخريجين
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/admin/requests"
            className="px-4 py-2 bg-sadat-navy text-white font-bold text-xs rounded-xl hover:bg-sadat-navyDark transition-colors shadow-sm flex items-center gap-1.5"
          >
            <Clock className="w-4 h-4 text-amber-300" />
            <span>طلبات الشهادات المعلقة ({summary.pendingCertificateRequests || 0})</span>
          </Link>
        </div>
      </div>

      {/* Operational Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="إجمالي الخريجين المسجلين"
          value={summary.totalGraduates || 0}
          subtitle="سجلات أكاديمية معتمدة"
          icon={Users}
          variant="primary"
        />
        <StatCard
          title="طلبات الشهادات المعلقة"
          value={summary.pendingCertificateRequests || 0}
          subtitle="تتطلب مراجعة واعتماد"
          icon={Clock}
          variant={summary.pendingCertificateRequests > 0 ? 'warning' : 'slate'}
          badge="مباشر"
        />
        <StatCard
          title="الشهادات الرسمية المصدرة"
          value={summary.issuedCertificates || 0}
          subtitle={`معدل الموافقة: ${summary.approvalRate || 100}%`}
          icon={Award}
          variant="success"
        />
        <StatCard
          title="استعلامات وتدقيق الشركات"
          value={summary.totalVerifications || 0}
          subtitle={`إيراد التحقق: ${summary.totalRevenueEgp || 0} ج.م`}
          icon={Building2}
          variant="slate"
        />
      </div>

      {/* Clearance Department Progress Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div>
            <h3 className="text-base font-bold text-sadat-navy">
              حالة إخلاء الطرف الإلزامي بالأقسام الأربعة
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              متابعة الإنجاز والاعتماد لكل جهة لمعالجة أي تعطيل في استخراج الشهادات
            </p>
          </div>
          <Link
            to="/admin/clearance"
            className="text-xs font-bold text-sadat-blue hover:underline flex items-center gap-1"
          >
            <span>إدارة إخلاء الطرف</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Student affairs */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <div className="flex items-center gap-2 text-sadat-navy font-bold text-xs">
              <Building className="w-4 h-4 text-sadat-blue" />
              <span>شؤون الطلاب والامتحانات</span>
            </div>
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-slate-500">تم الاعتماد:</span>
              <span className="font-bold text-emerald-700">{dept.student_affairs?.approved || 0}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">قيد المراجعة:</span>
              <span className="font-bold text-amber-700">{dept.student_affairs?.pending || 0}</span>
            </div>
          </div>

          {/* Finance */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <div className="flex items-center gap-2 text-sadat-navy font-bold text-xs">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              <span>الحسابات والخزينة</span>
            </div>
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-slate-500">تم الاعتماد:</span>
              <span className="font-bold text-emerald-700">{dept.finance?.approved || 0}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">قيد المراجعة / معلق:</span>
              <span className="font-bold text-amber-700">{dept.finance?.pending || 0}</span>
            </div>
          </div>

          {/* Library */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <div className="flex items-center gap-2 text-sadat-navy font-bold text-xs">
              <BookOpen className="w-4 h-4 text-amber-600" />
              <span>المكتبة المركزية والأبحاث</span>
            </div>
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-slate-500">تم الاعتماد:</span>
              <span className="font-bold text-emerald-700">{dept.library?.approved || 0}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">قيد المراجعة:</span>
              <span className="font-bold text-amber-700">{dept.library?.pending || 0}</span>
            </div>
          </div>

          {/* Military */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <div className="flex items-center gap-2 text-sadat-navy font-bold text-xs">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>إدارة التربية العسكرية</span>
            </div>
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-slate-500">تم الاعتماد:</span>
              <span className="font-bold text-emerald-700">{dept.military_education?.approved || 0}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">قيد المراجعة:</span>
              <span className="font-bold text-amber-700">{dept.military_education?.pending || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Requests Awaiting Decision */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div>
            <h3 className="text-base font-bold text-sadat-navy">
              طلبات الشهادات الأحدث الواردة (تتطلب مراجعة وقرار)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              مراجعة الوثائق وإصدار الشهادة الرسمية وتوليد السيريال والباركود
            </p>
          </div>
          <Link
            to="/admin/requests"
            className="text-xs font-bold text-sadat-blue hover:underline flex items-center gap-1"
          >
            <span>فتح قائمة المراجعة الكاملة</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        {pendingRequests.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            لا توجد طلبات شهادات جديدة معلقة حالياً
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-600 font-bold">
                  <th className="py-3 px-4">رقم الطلب</th>
                  <th className="py-3 px-4">الرقم الأكاديمي</th>
                  <th className="py-3 px-4">اسم الخريج</th>
                  <th className="py-3 px-4">نوع الشهادة</th>
                  <th className="py-3 px-4">تاريخ التقديم</th>
                  <th className="py-3 px-4">الحالة</th>
                  <th className="py-3 px-4 text-center">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingRequests.map((req) => (
                  <tr key={req._id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">{req.requestReference}</td>
                    <td className="py-3 px-4 font-mono font-bold text-sadat-navy">{req.studentId}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {req.graduateId?.personalInformation?.fullNameAr || '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{req.certificateType}</td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(req.createdAt).toLocaleDateString('ar-EG')}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={req.requestStatus} size="sm" />
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Link
                        to="/admin/requests"
                        className="px-3 py-1 bg-sadat-navy text-white font-bold rounded-lg hover:bg-sadat-navyDark transition-colors text-[11px]"
                      >
                        مراجعة واعتماد
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
