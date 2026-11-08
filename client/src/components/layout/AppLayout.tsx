import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { NotificationBell } from '../feedback/NotificationBell';
import {
  GraduationCap,
  LayoutDashboard,
  UserCheck,
  FileText,
  FileCheck2,
  FilePlus,
  Clock,
  Award,
  Users2,
  FileEdit,
  ShieldCheck,
  Search,
  Building2,
  BarChart3,
  LogOut,
  Menu,
  X,
  Globe,
  Sliders,
  CheckCircle,
} from 'lucide-react';

export const AppLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { language, toggleLanguage } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'admin':
        return { label: 'إدارة شؤون الخريجين', bg: 'bg-indigo-900 text-indigo-100 border-indigo-700' };
      case 'department_reviewer':
        return { label: `مراجع قسم (${user?.department || 'إداري'})`, bg: 'bg-sky-900 text-sky-100 border-sky-700' };
      case 'company':
        return { label: 'شريك توظيف / جهة معتمدة', bg: 'bg-emerald-900 text-emerald-100 border-emerald-700' };
      case 'student':
      default:
        return { label: 'خريج معتمد', bg: 'bg-blue-900 text-blue-100 border-blue-700' };
    }
  };

  const roleBadge = getRoleBadge(user?.role);

  // Student Navigation Items
  const studentNavItems = [
    { to: '/student', label: 'لوحة الخريج', icon: LayoutDashboard },
    { to: '/student/profile', label: 'الملف الأكاديمي والشخصي', icon: UserCheck },
    { to: '/student/clearance', label: 'متابعة إخلاء الطرف (4 جهات)', icon: FileCheck2 },
    { to: '/student/documents', label: 'مركز رفع المستندات', icon: FileText },
    { to: '/student/request-certificate', label: 'طلب استخراج شهادة', icon: FilePlus },
    { to: '/student/requests', label: 'طلباتي ومتابعتها', icon: Clock },
    { to: '/student/certificates', label: 'شهاداتي الرسمية الصادرة', icon: Award },
    { to: '/student/delegation', label: 'طلب تفويض استلام', icon: Users2 },
    { to: '/student/corrections', label: 'طلب تصحيح بيانات أكاديمية', icon: FileEdit },
  ];

  // Admin Navigation Items
  const adminNavItems = [
    { to: '/admin', label: 'مركز العمليات والإحصاءات', icon: LayoutDashboard },
    { to: '/admin/graduates', label: 'سجلات وقوائم الخريجين', icon: Search },
    { to: '/admin/requests', label: 'مراجعة طلبات الشهادات', icon: FileText },
    { to: '/admin/clearance', label: 'مصفوفة إخلاء الطرف', icon: FileCheck2 },
    { to: '/admin/certificates', label: 'الشهادات الصادرة والتحقق', icon: Award },
    { to: '/admin/delegations', label: 'طلبات تفويض الاستلام', icon: Users2 },
    { to: '/admin/corrections', label: 'طلبات التصحيح والتصعيد', icon: FileEdit },
    { to: '/admin/verifications', label: 'استعلامات وتدقيق الشركات', icon: Building2 },
    { to: '/admin/analytics', label: 'التقارير والمؤشرات العامة', icon: BarChart3 },
    ...(user?.role === 'admin'
      ? [{ to: '/admin/users', label: 'إدارة المستخدمين والصلاحيات', icon: Sliders }]
      : []),
  ];

  // Company Navigation Items
  const companyNavItems = [
    { to: '/company', label: 'لوحة جهة العمل', icon: LayoutDashboard },
    { to: '/company/new-request', label: 'التحقق من صحة شهادة', icon: ShieldCheck },
    { to: '/company/history', label: 'سجل التحقق والإيصالات', icon: Clock },
  ];

  let currentNavItems = studentNavItems;
  if (user?.role === 'admin' || user?.role === 'department_reviewer') {
    currentNavItems = adminNavItems;
  } else if (user?.role === 'company') {
    currentNavItems = companyNavItems;
  }

  return (
    <div className="min-h-screen bg-sadat-bg flex flex-col font-arabic">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden p-2 text-slate-600 hover:text-sadat-navy rounded-lg hover:bg-slate-100"
            >
              {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-sadat-navy flex items-center justify-center text-white shadow-sm group-hover:bg-sadat-navyDark transition-colors">
                <GraduationCap className="w-6 h-6 text-amber-300" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-base font-extrabold text-sadat-navy leading-tight">
                  أكاديمية السادات للعلوم الإدارية
                </h1>
                <p className="text-xs text-sadat-muted font-medium">
                  منظومة الخدمات الرقمية لشؤون الخريجين
                </p>
              </div>
            </Link>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3">
            {/* Verification link */}
            <Link
              to="/verify"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sadat-navy bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span>التحقق السريع من شهادة</span>
            </Link>

            {/* Language Toggle */}
            <button
              onClick={toggleLanguage}
              className="p-2 text-slate-600 hover:text-sadat-navy hover:bg-slate-100 rounded-xl transition-colors flex items-center gap-1 text-xs font-bold"
              title="تغيير اللغة"
            >
              <Globe className="w-4 h-4 text-slate-500" />
              <span>{language === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            {/* Notifications */}
            <NotificationBell />

            {/* User Profile Pill */}
            <div className="flex items-center gap-2 pr-2 border-r border-slate-200">
              <div className="hidden md:block text-left text-xs">
                <div className="font-bold text-slate-800">{user?.name}</div>
                <div className="text-[10px] text-slate-500">{user?.email}</div>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                title="تسجيل الخروج"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 right-0 z-30 w-72 bg-sadat-navy text-white flex flex-col transform transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
            isSidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
          }`}
        >
          {/* Sidebar Role Card */}
          <div className="p-5 border-b border-slate-700/60 bg-sadat-navyDark/40">
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${roleBadge.bg}`}>
                {roleBadge.label}
              </span>
            </div>
            <div className="mt-3">
              <p className="text-sm font-bold text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-300 mt-0.5 truncate">{user?.email}</p>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="flex-1 overflow-y-auto p-4 space-y-1 text-sm">
            {currentNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setIsSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium transition-all ${
                    isActive
                      ? 'bg-sadat-blue text-white shadow-sm font-bold'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-amber-300' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Footer Branding Info */}
          <div className="p-4 border-t border-slate-700/60 text-[11px] text-slate-400 text-center">
            <p className="font-semibold text-slate-300">أكاديمية السادات للعلوم الإدارية</p>
            <p className="text-slate-500 mt-0.5">بوابة شؤون الخريجين الرقمية — 2026</p>
          </div>
        </aside>

        {/* Sidebar Overlay on mobile */}
        {isSidebarOpen && (
          <div
            className="fixed inset-0 bg-slate-900/60 z-20 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
