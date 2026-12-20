import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { StatCard } from '../../components/common/StatCard';
import { SadatLoader } from '../../components/common/SadatLoader';
import {
  GraduationCap,
  FileCheck2,
  FileText,
  Award,
  AlertCircle,
  Clock,
  ArrowLeft,
  Download,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [profileData, setProfileData] = useState<any>(null);
  const [clearanceData, setClearanceData] = useState<any>(null);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setIsLoading(true);
        const [profileRes, clearanceRes, certsRes, reqsRes] = await Promise.all([
          api.get('/graduates/me'),
          api.get('/clearance/my'),
          api.get('/certificates/my-issued'),
          api.get('/certificates/my-requests'),
        ]);

        if (profileRes.data.success) {
          setProfileData(profileRes.data.data.graduate);
        }
        if (clearanceRes.data.success) {
          setClearanceData(clearanceRes.data.data.clearance);
        }
        if (certsRes.data.success) {
          setCertificates(certsRes.data.data);
        }
        if (reqsRes.data.success) {
          setRequests(reqsRes.data.data);
        }
      } catch (err) {
        console.error('Failed to load student dashboard:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboard();
  }, []);

  if (isLoading) {
    return <SadatLoader message={t('stu_loading', 'جاري تحميل ملف الخريج وخدمات الأكاديمية...', 'Loading graduate profile and Academy services...')} />;
  }

  const isClearanceComplete = clearanceData?.overallStatus === 'completed';

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-sadat-navy via-sadat-navyDark to-sadat-blue text-white p-6 sm:p-8 shadow-md relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs bg-amber-400/20 text-amber-300 font-bold px-3 py-1 rounded-full border border-amber-400/30">
              {t('stu_acad', 'أكاديمية السادات للعلوم الإدارية', 'Sadat Academy for Management Sciences')}
            </span>
            <span className="text-xs text-slate-300">
              {t('stu_id', 'الرقم الأكاديمي:', 'Student ID:')} <span className="font-mono text-white font-bold">{profileData?.studentId}</span>
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {t('stu_welcome', 'مرحباً بك،', 'Welcome,')} {language === 'en' ? (profileData?.personalInformation?.fullNameEn || profileData?.personalInformation?.fullNameAr || user?.name) : (profileData?.personalInformation?.fullNameAr || user?.name)}
          </h2>
          <p className="text-sm text-slate-200 max-w-2xl leading-relaxed">
            {profileData?.academicInformation?.faculty} — قسم {profileData?.academicInformation?.department} ({profileData?.academicInformation?.graduationRound} {profileData?.academicInformation?.graduationYear})
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={t('stu_clr_status', 'حالة إخلاء الطرف', 'Clearance Status')}
          value={isClearanceComplete ? t('stu_clr_done', 'مكتمل بالكامل', 'Fully Completed') : t('stu_clr_prog', 'قيد المتابعة', 'In Progress')}
          subtitle={isClearanceComplete ? t('stu_clr_elig', 'مؤهل لطلب الشهادات', 'Eligible for Certificates') : t('stu_clr_pend', 'يرجى استيفاء الأقسام', 'Pending Departments')}
          icon={FileCheck2}
          variant={isClearanceComplete ? 'success' : 'warning'}
        />
        <StatCard
          title={t('stu_certs', 'الشهادات الرسمية الصادرة', 'Issued Certificates')}
          value={certificates.length}
          subtitle={t('stu_certs_sub', 'معتمدة ومزودة برمز QR', 'Signed with QR Code')}
          icon={Award}
          variant="primary"
        />
        <StatCard
          title={t('stu_reqs', 'الطلبات قيد المراجعة', 'Pending Requests')}
          value={requests.filter((r) => r.requestStatus === 'submitted' || r.requestStatus === 'under_review').length}
          subtitle={t('stu_reqs_sub', 'لدى إدارة شؤون الخريجين', 'At Graduates Affairs')}
          icon={Clock}
          variant="slate"
        />
        <StatCard
          title={t('stu_gpa', 'المعدل التراكمي / التقدير', 'Cumulative GPA / Grade')}
          value={profileData?.academicInformation?.cumulativeGpa ? `${profileData.academicInformation.cumulativeGpa} GPA` : t('stu_verified', 'معتمد', 'Verified')}
          subtitle={profileData?.academicInformation?.gradeEquivalent?.split('(')[0] || t('stu_exc', 'ممتاز', 'Excellent')}
          icon={GraduationCap}
          variant="primary"
        />
      </div>

      {/* Clearance Matrix Quick Preview Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-sadat-navy">مصفوفة إخلاء الطرف الإلزامي (4 جهات)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              شرط إلزامي مسبق للتمكن من استخراج شهادات التخرج الرسمية وبيان الدرجات
            </p>
          </div>
          <Link
            to="/student/clearance"
            className="text-xs font-bold text-sadat-blue hover:underline flex items-center gap-1"
          >
            <span>التفاصيل الكاملة</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {clearanceData?.stages?.map((stage: any) => (
            <div
              key={stage.department}
              className={`p-4 rounded-xl border transition-all ${
                stage.status === 'approved'
                  ? 'border-green-200 bg-green-50/50'
                  : stage.status === 'action_required'
                  ? 'border-amber-200 bg-amber-50/50'
                  : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-800">{stage.departmentNameAr}</span>
                <StatusBadge status={stage.status} size="sm" />
              </div>
              <p className="text-[11px] text-slate-600 line-clamp-2 mt-1">
                {stage.comments || 'قيد مراجعة القسم المختص'}
              </p>
            </div>
          ))}
        </div>

        {!isClearanceComplete && (
          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                إخلاء الطرف غير مكتمل بعد. يرجى مراجعة الأقسام المتبقية لتتمكن من تقديم طلب استخراج الشهادة.
              </span>
            </div>
            <Link
              to="/student/clearance"
              className="px-3 py-1 bg-amber-600 text-white font-bold rounded-lg hover:bg-amber-700 transition-colors shrink-0 mr-2"
            >
              استكمال الإجراءات
            </Link>
          </div>
        )}
      </div>

      {/* Issued Certificates & Quick Actions Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Issued Certificates */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-bold text-sadat-navy">الشهادات الرسمية المعتمدة</h3>
              <p className="text-xs text-slate-500 mt-0.5">الشهادات الصادرة رسمياً والمزودة بالختم ورمز التحقق QR</p>
            </div>
            <Link
              to="/student/certificates"
              className="text-xs font-bold text-sadat-blue hover:underline flex items-center gap-1"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>

          {certificates.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Award className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm font-semibold">لا توجد شهادات صادرة بعد</p>
              <p className="text-xs mt-1 text-slate-400">
                {isClearanceComplete
                  ? 'يمكنك الآن تقديم طلب استخراج شهادتك الرسمية'
                  : 'استكمل إخلاء الطرف أولاً لتتمكن من استخراج شهادتك'}
              </p>
              {isClearanceComplete && (
                <Link
                  to="/student/request-certificate"
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-sadat-navy text-white text-xs font-bold rounded-xl hover:bg-sadat-navyDark"
                >
                  <FileText className="w-4 h-4" />
                  <span>طلب استخراج شهادة جديدة</span>
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {certificates.map((cert) => (
                <div
                  key={cert._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-sadat-blue/50 transition-all bg-slate-50/40 gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-sadat-navy">{cert.certificateTitleAr}</span>
                      <StatusBadge status={cert.verificationStatus} size="sm" />
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-3">
                      <span>السيريال: <span className="font-mono font-bold text-slate-700">{cert.serialNumber}</span></span>
                      <span>تاريخ الإصدار: {new Date(cert.issueDate).toLocaleDateString('ar-EG')}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={cert.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-sadat-navy bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors shadow-sm"
                    >
                      <Download className="w-4 h-4 text-sadat-blue" />
                      <span>تحميل PDF</span>
                    </a>
                    <Link
                      to={`/verify/${cert.serialNumber}`}
                      target="_blank"
                      className="p-1.5 text-slate-500 hover:text-sadat-navy hover:bg-slate-100 rounded-lg transition-colors"
                      title="صفحة التحقق الرسمية"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right 1 Col: Quick Action Services */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-lg font-bold text-sadat-navy pb-3 border-b border-slate-100">
            الخدمات الإدارية المتاحة
          </h3>

          <div className="space-y-2.5">
            <Link
              to="/student/request-certificate"
              className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                isClearanceComplete
                  ? 'border-blue-200 bg-blue-50/40 hover:bg-blue-50 text-sadat-navy font-bold'
                  : 'border-slate-200 bg-slate-50 opacity-60 pointer-events-none'
              }`}
            >
              <div className="p-2 rounded-lg bg-sadat-navy text-white">
                <FileText className="w-5 h-5" />
              </div>
              <div className="text-right">
                <div className="text-xs font-bold">طلب استخراج شهادة تخرج</div>
                <div className="text-[10px] text-slate-500">
                  {isClearanceComplete ? 'متاح للتقديم الفوري' : 'يتطلب إتمام إخلاء الطرف'}
                </div>
              </div>
            </Link>

            <Link
              to="/student/documents"
              className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition-all text-slate-800"
            >
              <div className="p-2 rounded-lg bg-slate-100 text-slate-700">
                <FileText className="w-5 h-5" />
              </div>
              <div className="text-right">
                <div className="text-xs font-bold">رفع مستند رسمي جديد</div>
                <div className="text-[10px] text-slate-500">إيصال سداد، بطاقة، صور شخصية</div>
              </div>
            </Link>

            <Link
              to="/student/delegation"
              className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition-all text-slate-800"
            >
              <div className="p-2 rounded-lg bg-slate-100 text-slate-700">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="text-right">
                <div className="text-xs font-bold">توكيل شخص لاستلام الشهادة</div>
                <div className="text-[10px] text-slate-500">توكيل رسمي أو درجة قرابة أولى</div>
              </div>
            </Link>

            <Link
              to="/student/corrections"
              className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition-all text-slate-800"
            >
              <div className="p-2 rounded-lg bg-slate-100 text-slate-700">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="text-right">
                <div className="text-xs font-bold">طلب تصحيح بيان أكاديمي</div>
                <div className="text-[10px] text-slate-500">اسم بالإنجليزية، تقدير، رقم قومي</div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

