import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, ArrowLeft, ArrowRight, LogOut, UserCheck, Globe } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { navigateToCareerPortal } from '../../utils/careerPortal';
import Logo from '../../assets/logo.jpg';
import careerPortalBg from '../../assets/career-portal-bg.jpg';
import graduatesAffairsBg from '../../assets/graduates-affairs-bg.jpg';

export const StudentPortalSelector: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, token, logout } = useAuth();
  const { language, toggleLanguage } = useLanguage();
  const isArabic = language === 'ar';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleEnterGraduatesAffairs = () => {
    navigate('/student');
  };

  const handleEnterCareerPortal = () => {
    navigateToCareerPortal(user, profile, token);
  };

  const displayName = isArabic
    ? profile?.personalInformation?.fullNameAr || profile?.nameAr || user?.name || 'طالب / خريج'
    : profile?.personalInformation?.fullNameEn ||
      profile?.nameEn ||
      profile?.personalInformation?.fullNameAr ||
      profile?.nameAr ||
      user?.name ||
      'Graduate';
  const studentCode = profile?.studentId || user?.email;
  const ArrowIcon = isArabic ? ArrowLeft : ArrowRight;

  return (
    <div
      dir={isArabic ? 'rtl' : 'ltr'}
      className={`relative min-h-screen w-full overflow-hidden grid grid-cols-1 md:grid-cols-2 bg-[#061830] select-none ${isArabic ? 'font-arabic' : 'font-sans'
        }`}
      style={
        isArabic ? { fontFamily: "'IBM Plex Sans Arabic', 'Cairo', sans-serif" } : undefined
      }
    >
      {/* Top Floating Account, Language & Logout Pill */}
      <div
        className={`fixed top-4 sm:top-6 ${isArabic ? 'left-4 sm:left-6' : 'right-4 sm:right-6'
          } z-30 flex items-center gap-2 bg-white/92 backdrop-blur-md px-3 py-1.5 rounded-full shadow-lg border border-white/60`}
      >
        <div className="flex items-center gap-2 px-1">
          <div className="w-7 h-7 rounded-full bg-[#0A2540] text-white flex items-center justify-center shrink-0">
            <UserCheck className="w-3.5 h-3.5" />
          </div>
          <div className={`leading-tight ${isArabic ? 'text-right' : 'text-left'}`}>
            <div className="text-xs font-bold text-[#0A2540] max-w-[140px] truncate">
              {displayName}
            </div>
            {studentCode && (
              <div className="text-[10px] font-medium text-slate-500 max-w-[140px] truncate">
                {studentCode}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={toggleLanguage}
          title={isArabic ? 'Switch to English' : 'التبديل إلى العربية'}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold text-[#0A2540] bg-slate-100 hover:bg-slate-200 transition-colors"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{isArabic ? 'EN' : 'عربي'}</span>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          title={isArabic ? 'تسجيل الخروج' : 'Sign out'}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{isArabic ? 'خروج' : 'Logout'}</span>
        </button>
      </div>

      {/* PANE 1 (Right in RTL / Left in LTR): Sadat Academy Careers Portal */}
      <section className="relative min-h-[50vh] md:min-h-screen flex items-center justify-center overflow-hidden">
        <img
          src={careerPortalBg}
          alt={isArabic ? 'خلفية بوابة التوظيف لأكاديمية السادات' : 'Sadat Academy Careers Portal Background'}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/80 via-white/60 to-sky-50/75" />

        {/* Subtle Center Seam Shadow on Desktop */}
        <div
          aria-hidden="true"
          className={`hidden md:block absolute inset-y-0 ${isArabic ? 'left-0 bg-gradient-to-r' : 'right-0 bg-gradient-to-l'
            } w-8 from-[#061830]/15 to-transparent pointer-events-none`}
        />

        <div className="relative z-10 flex flex-col items-center text-center px-6 sm:px-10 py-14 max-w-md w-full">
          {/* Symmetrical Circular Emblem */}
          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-white p-1.5 shadow-xl ring-4 ring-[#0A2540]/10 overflow-hidden mb-6 flex items-center justify-center">
            <img
              src={Logo}
              alt="Sadat Academy for Management Sciences"
              className="w-full h-full object-contain rounded-full"
            />
          </div>

          <h1 className="text-3xl sm:text-4xl font-black leading-tight tracking-tight text-[#0A2540] font-cairo">
            {isArabic ? (
              <>
                بوابة التوظيف <span className="text-[#088A9E]">لأكاديمية السادات</span>
              </>
            ) : (
              <>
                Sadat Academy <span className="block text-[#088A9E]">Careers Portal</span>
              </>
            )}
          </h1>

          <div className="mt-3.5 w-16 h-1 rounded-full bg-[#088A9E]" />

          <p className="mt-4 text-sm sm:text-base text-slate-600 font-medium leading-relaxed min-h-[3rem] max-w-sm">
            {isArabic
              ? 'استكشف الفرص الوظيفية وبناء السيرة الذاتية وطور مسارك المهني'
              : 'Explore career opportunities and grow your career'}
          </p>

          <button
            type="button"
            onClick={handleEnterCareerPortal}
            className="mt-7 group w-64 sm:w-72 inline-flex items-center justify-between gap-3 px-3 py-2.5 rounded-full bg-gradient-to-r from-[#062442] via-[#0B4F6C] to-[#088A9E] text-white font-bold text-sm sm:text-base shadow-[0_12px_28px_rgba(8,138,158,0.35)] hover:shadow-[0_16px_36px_rgba(8,138,158,0.5)] hover:scale-[1.02] active:scale-[0.99] transition-all"
          >
            <span className="flex-1 text-center">
              {isArabic ? 'الانتقال إلى بوابة التوظيف' : 'Go to Careers Portal'}
            </span>
            <span className="w-9 h-9 rounded-full bg-white/15 border border-white/25 text-white flex items-center justify-center shrink-0 transition-transform">
              <ArrowIcon className="w-4 h-4" />
            </span>
          </button>
        </div>
      </section>

      {/* PANE 2 (Left in RTL / Right in LTR): Graduates Affairs */}
      <section className="relative min-h-[50vh] md:min-h-screen flex items-center justify-center overflow-hidden">
        <img
          src={graduatesAffairsBg}
          alt={isArabic ? 'مبنى أكاديمية السادات' : 'Sadat Academy Campus'}
          className="absolute inset-0 w-full h-full object-cover object-center scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#081F3D]/60 via-[#071A33]/72 to-[#041226]/85" />

        <div className="relative z-10 flex flex-col items-center text-center px-6 sm:px-10 py-14 max-w-md w-full">
          {/* Symmetrical Circular Emblem */}
          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-white/15 backdrop-blur-sm border-2 border-white/30 text-white shadow-xl mb-6 flex items-center justify-center">
            <GraduationCap className="w-14 h-14 sm:w-16 sm:h-16 stroke-[1.6]" />
          </div>

          <h2 className="text-3xl sm:text-4xl font-black leading-tight tracking-tight text-white font-cairo drop-shadow-sm">
            {isArabic ? 'شؤون الخريجين' : 'Graduates Affairs'}
          </h2>

          <div className="mt-3.5 w-16 h-1 rounded-full bg-white/70" />

          <p className="mt-4 text-sm sm:text-base text-slate-200 font-normal leading-relaxed min-h-[3rem] max-w-sm">
            {isArabic
              ? 'استخراج الشهادات الرسمية ومتابعة إخلاء الطرف والخدمات الأكاديمية'
              : 'Access your certificates, services and more'}
          </p>

          <button
            type="button"
            onClick={handleEnterGraduatesAffairs}
            className="mt-7 group w-64 sm:w-72 inline-flex items-center justify-between gap-3 px-3 py-2.5 rounded-full bg-white text-[#0A2540] font-bold text-sm sm:text-base shadow-[0_12px_30px_rgba(0,0,0,0.35)] hover:shadow-[0_16px_36px_rgba(0,0,0,0.45)] hover:scale-[1.02] active:scale-[0.99] transition-all"
          >
            <span className="flex-1 text-center">
              {isArabic ? 'الدخول إلى شؤون الخريجين' : 'Go to Graduates Affairs'}
            </span>
            <span className="w-9 h-9 rounded-full bg-[#0A2540] text-white flex items-center justify-center shrink-0 transition-transform">
              <ArrowIcon className="w-4 h-4" />
            </span>
          </button>
        </div>
      </section>
    </div>
  );
};
