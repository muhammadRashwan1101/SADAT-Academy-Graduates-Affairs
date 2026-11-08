import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  Building2,
  ShieldCheck,
  Clock,
  CreditCard,
  PlusCircle,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';

export const CompanyDashboard: React.FC = () => {
  const { user, profile } = useAuth();
  const [history, setHistory] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadCompanyData = async () => {
      try {
        setIsLoading(true);
        const res = await api.get('/verification/company/history');
        if (res.data.success) {
          setHistory(res.data.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    loadCompanyData();
  }, []);

  if (isLoading) {
    return (
      <div className="py-20 text-center">
        <div className="animate-spin w-10 h-10 border-4 border-sadat-navy border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-sm text-slate-500 font-medium">جاري تحميل لوحة جهة العمل...</p>
      </div>
    );
  }

  const verifiedCount = history.filter((h) => h.verificationStatus === 'verified').length;
  const pendingPaymentCount = history.filter((h) => h.paymentStatus === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-sadat-navy via-slate-900 to-sadat-blue text-white p-6 sm:p-8 shadow-md">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs bg-emerald-500/20 text-emerald-300 font-bold px-3 py-1 rounded-full border border-emerald-500/30">
              بوابة التحقق المؤسسي المعتمد للشركات
            </span>
            <span className="text-xs text-slate-300 font-mono">
              سجل تجاري: {profile?.registrationNumber || 'معتمد'}
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            مرحباً بك، {profile?.companyName || user?.name}
          </h2>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            التحقق الرقمي الفوري والمباشر من صحة شهادات وبيانات خريجي أكاديمية السادات للعلوم الإدارية
          </p>
        </div>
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
          subtitle="رسوم مقررة للمصادقة"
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
                متابعة نتائج تدقيق الشهادات وحالة الدفع الإلكتروني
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
                      {req.feeAmount} ج.م ({req.paymentStatus === 'completed' ? 'مسدد' : 'بانتظار السداد'})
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
            بدء تحقق جديد
          </h3>

          <p className="text-xs text-slate-600 leading-relaxed">
            يمكنك إدخال الرقم التسلسلي المدون على شهادة التخرج الرسمية أو مسح رمز QR للتأكد الفوري من صحة ومطابقة المؤهل الأكاديمي.
          </p>

          <Link
            to="/company/new-request"
            className="w-full py-3 px-4 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 text-xs"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>تقديم طلب تحقق من شهادة</span>
          </Link>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-500 space-y-1">
            <span className="font-bold text-slate-700 block">الرسوم المقررة للمصادقة:</span>
            <p>350 ج.م لكل استعلام رسمي صادر ومختوم من إدارة شؤون الخريجين.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
