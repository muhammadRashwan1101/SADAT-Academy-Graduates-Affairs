import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { SadatLoader } from '../../components/common/SadatLoader';
import { useLanguage } from '../../context/LanguageContext';
import {
  GraduationCap,
  User,
  Phone,
  MapPin,
  Lock,
  Save,
  CheckCircle2,
  AlertCircle,
  FileEdit,
  Building,
  Calendar,
} from 'lucide-react';

export const StudentProfile: React.FC = () => {
  const { t } = useLanguage();
  const [profile, setProfile] = useState<any>(null);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchProfile = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/graduates/me');
      if (res.data.success) {
        const grad = res.data.data.graduate;
        setProfile(grad);
        setPhone(grad.personalInformation.phone || '');
        setAddress(grad.personalInformation.address || '');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleUpdateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);
    setIsSaving(true);

    try {
      const res = await api.patch(`/graduates/${profile._id}/contact`, {
        phone,
        address,
      });
      if (res.data.success) {
        setSuccessMsg(t('prof_saved', 'تم تحديث بيانات الاتصال بنجاح.', 'Contact details updated successfully.'));
        setProfile(res.data.data);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || t('prof_err', 'فشل تحديث بيانات الاتصال.', 'Failed to update contact details.'));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <SadatLoader message={t('prof_loading', 'جاري تحميل الملف الأكاديمي للخريج...', 'Loading graduate academic profile...')} />;
  }

  const acad = profile?.academicInformation || {};
  const pers = profile?.personalInformation || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            {t('prof_title', 'ملف الخريج والسجل الأكاديمي', 'Graduate Profile & Academic Record')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t('prof_sub', 'البيانات الرسمية المعتمدة لدى الإدارة العامة لشؤون الخريجين بأكاديمية السادات', 'Official verified records at Sadat Academy Graduates Affairs')}
          </p>
        </div>

        <Link
          to="/student/corrections"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-sadat-navy bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors shadow-sm"
        >
          <FileEdit className="w-4 h-4 text-sadat-blue" />
          <span>طلب تصحيح بيان أكاديمي رسمي</span>
        </Link>
      </div>

      {/* Notice Banner */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-between gap-4 text-xs text-blue-900">
        <div className="flex items-center gap-3">
          <Lock className="w-5 h-5 text-sadat-navy shrink-0" />
          <span>
            <strong>البيانات الأكاديمية والاسم الرسمي محميان من التعديل المباشر:</strong> لضمان النزاهة المؤسسية، أي تعديل على الاسم أو التقدير يتطلب تقديم طلب تصحيح رسمي معتمد بمستندات ثبوتية وموافقة السلطة المختصة.
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Academic & Personal Data */}
        <div className="lg:col-span-2 space-y-6">
          {/* Academic Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-base font-bold text-sadat-navy flex items-center gap-2 pb-3 border-b border-slate-100 mb-4">
              <GraduationCap className="w-5 h-5 text-sadat-blue" />
              <span>البيانات الأكاديمية ودرجة التخرج</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block mb-0.5">الكلية:</span>
                <span className="font-bold text-slate-800 text-sm">{acad.faculty}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block mb-0.5">القسم / التخصص:</span>
                <span className="font-bold text-slate-800 text-sm">{acad.department}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block mb-0.5">المقر / الفرع:</span>
                <span className="font-bold text-slate-800">{acad.branch}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block mb-0.5">نظام الدراسة:</span>
                <span className="font-bold text-slate-800">{acad.studySystem}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block mb-0.5">سنة ودور التخرج:</span>
                <span className="font-bold text-slate-800">دور {acad.graduationRound} {acad.graduationYear}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block mb-0.5">سنة الالتحاق:</span>
                <span className="font-bold text-slate-800">{acad.enrollmentYear}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block mb-0.5">التقدير العام التراكمي:</span>
                <span className="font-bold text-sadat-navy text-sm">{acad.gradeEquivalent}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block mb-0.5">المعدل التراكمي (GPA):</span>
                <span className="font-bold text-sadat-navy text-sm font-mono">{acad.cumulativeGpa || '—'} / 4.00</span>
              </div>
            </div>
          </div>

          {/* Personal Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-base font-bold text-sadat-navy flex items-center gap-2 pb-3 border-b border-slate-100 mb-4">
              <User className="w-5 h-5 text-sadat-blue" />
              <span>البيانات الشخصية الثبوتية</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block mb-0.5">الاسم الكامل (باللغة العربية):</span>
                <span className="font-bold text-slate-800 text-sm">{pers.fullNameAr}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block mb-0.5">Full Name (English):</span>
                <span className="font-bold text-slate-800 text-sm font-sans">{pers.fullNameEn}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block mb-0.5">الرقم القومي:</span>
                <span className="font-bold text-slate-800 font-mono tracking-wider">{pers.nationalId}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block mb-0.5">تاريخ الميلاد:</span>
                <span className="font-bold text-slate-800">{pers.birthDate}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block mb-0.5">الجنسية:</span>
                <span className="font-bold text-slate-800">{pers.nationality}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block mb-0.5">النوع:</span>
                <span className="font-bold text-slate-800">{pers.gender === 'male' ? 'ذكر' : 'أنثى'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Editable Contact Info */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit space-y-4">
          <h3 className="text-base font-bold text-sadat-navy flex items-center gap-2 pb-3 border-b border-slate-100">
            <Phone className="w-5 h-5 text-sadat-blue" />
            <span>بيانات الاتصال والعنوان</span>
          </h3>

          <p className="text-xs text-slate-500 leading-relaxed">
            يمكنك تحديث رقم هاتفك وعنوان المراسلات الحالي لضمان سهولة التواصل وإشعارك باستلام الشهادات.
          </p>

          {successMsg && (
            <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleUpdateContact} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                رقم الهاتف المحمول (مفعل بالواتساب)
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 font-sans"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                العنوان الحالي بالتفصيل
              </label>
              <textarea
                required
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-2.5 px-4 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSaving ? (
                <span>جاري الحفظ...</span>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>حفظ التعديلات</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

