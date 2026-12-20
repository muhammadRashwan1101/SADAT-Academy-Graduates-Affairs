import React, { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import api from '../../services/api';
import { NotificationBell } from '../feedback/NotificationBell';
import { GraduatesAssistantChat } from '../student/GraduatesAssistantChat';
import { navigateToCareerPortal } from '../../utils/careerPortal';
import {
  GraduationCap,
  Briefcase,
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
  Calendar,
  Layers,
  Inbox,
  User,
  Loader2,
  ArrowRight,
  ExternalLink,
  ScanLine,
} from 'lucide-react';
import Logo from '../../assets/logo.jpg';

export const AppLayout: React.FC = () => {
  const { user, profile, token, logout } = useAuth();
  const { language, direction, toggleLanguage, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [headerSearchQuery, setHeaderSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<{
    students: any[];
    certificateRequests: any[];
    clearances: any[];
    verifications: any[];
    companies: any[];
    totalResults: number;
  }>({
    students: [],
    certificateRequests: [],
    clearances: [],
    verifications: [],
    companies: [],
    totalResults: 0,
  });

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const isAdmin = user?.role === 'admin' || user?.role === 'department_reviewer';

  // Debounced global search effect
  useEffect(() => {
    const q = headerSearchQuery.trim();
    if (!q || q.length < 2) {
      setSearchResults({
        students: [],
        certificateRequests: [],
        clearances: [],
        verifications: [],
        companies: [],
        totalResults: 0,
      });
      setIsSearching(false);
      return;
    }

    if (!isAdmin) return;

    setIsSearching(true);
    const debounceTimer = setTimeout(async () => {
      try {
        const res = await api.get('/admin/global-search', { params: { q } });
        if (res.data?.success) {
          setSearchResults(res.data.data);
          setIsSearchOpen(true);
        }
      } catch (err) {
        console.error('Header global search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [headerSearchQuery, isAdmin]);

  // Click outside and escape listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headerSearchQuery.trim()) return;
    setIsSearchOpen(false);
    if (user?.role === 'admin' || user?.role === 'department_reviewer') {
      navigate(`/admin/graduates?search=${encodeURIComponent(headerSearchQuery.trim())}`);
    } else {
      navigate(`/verify/${encodeURIComponent(headerSearchQuery.trim())}`);
    }
  };

  const handleSelectResult = (url: string) => {
    setIsSearchOpen(false);
    setHeaderSearchQuery('');
    navigate(url);
  };

  // Navigation Items
  const studentNavItems = [
    { to: '/student', label: t('nav_stu_dash', 'لوحة الخريج', 'Graduate Dashboard'), icon: LayoutDashboard },
    { to: '/student/profile', label: t('nav_stu_prof', 'الملف الأكاديمي والشخصي', 'Academic & Personal Profile'), icon: UserCheck },
    { to: '/student/clearance', label: t('nav_stu_clr', 'متابعة إخلاء الطرف (4 جهات)', 'Clearance Tracking (4 Depts)'), icon: FileCheck2 },
    { to: '/student/documents', label: t('nav_stu_docs', 'مركز رفع المستندات', 'Document Upload Center'), icon: FileText },
    { to: '/student/ocr-scanner', label: t('nav_stu_ocr', 'ماسح الوثائق الأكاديمية (OCR)', 'Academic Document Scanner (OCR)'), icon: ScanLine },
    { to: '/student/request-certificate', label: t('nav_stu_reqc', 'طلب استخراج شهادة', 'Request Certificate'), icon: FilePlus },
    { to: '/student/requests', label: t('nav_stu_reqs', 'طلباتي ومتابعتها', 'My Requests & Tracking'), icon: Clock },
    { to: '/student/certificates', label: t('nav_stu_certs', 'شهاداتي الرسمية الصادرة', 'My Issued Certificates'), icon: Award },
    { to: '/student/delegation', label: t('nav_stu_del', 'طلب توكيل استلام', 'Delegation Request'), icon: Users2 },
    { to: '/student/corrections', label: t('nav_stu_corr', 'طلب تصحيح بيانات أكاديمية', 'Data Correction Request'), icon: FileEdit },
  ];

  const adminNavItems = [
    { to: '/admin', label: t('nav_adm_dash', 'لوحة التحكم الرئيسية', 'Admin Dashboard'), icon: LayoutDashboard },
    { to: '/admin/graduates', label: t('nav_adm_grads', 'سجلات وقوائم الخريجين', 'Graduate Records'), icon: Search },
    { to: '/admin/requests', label: t('nav_adm_reqs', 'طلبات استخراج الشهادات', 'Certificate Requests'), icon: FileText },
    { to: '/admin/clearance', label: t('nav_adm_clr', 'متابعة إخلاء الطرف', 'Clearance Management'), icon: FileCheck2 },
    { to: '/admin/delegations', label: t('nav_adm_del', 'التوكيلات الرسمية', 'Official Delegations'), icon: Users2 },
    { to: '/admin/corrections', label: t('nav_adm_corr', 'مذكرات تصحيح البيانات', 'Data Corrections'), icon: FileEdit },
    { to: '/admin/analytics', label: t('nav_adm_ana', 'تقارير الجودة ومجلس الأكاديمية', 'Quality & Analytics Reports'), icon: BarChart3 },
    { to: '/admin/document-reviews', label: t('nav_adm_docr', 'مراجعة المستندات الواردة', 'Incoming Document Reviews'), icon: Inbox },
    { to: '/admin/verifications', label: t('nav_adm_ver', 'استعلامات وتدقيق الشركات', 'Company & Legacy Verifications'), icon: Building2 },
    ...(user?.role === 'admin'
      ? [{ to: '/admin/users', label: t('nav_adm_usr', 'إدارة المستخدمين والصلاحيات', 'Users & Permissions'), icon: Sliders }]
      : []),
  ];

  const companyNavItems = [
    { to: '/company', label: t('nav_cmp_dash', 'لوحة جهة العمل', 'Employer Dashboard'), icon: LayoutDashboard },
    { to: '/company/new-request', label: t('nav_cmp_new', 'التحقق من صحة شهادة', 'Verify a Certificate'), icon: ShieldCheck },
    { to: '/company/history', label: t('nav_cmp_hist', 'سجل التحقق والإيصالات', 'Verification History'), icon: Clock },
  ];

  let currentNavItems = studentNavItems;
  if (isAdmin) {
    currentNavItems = adminNavItems;
  } else if (user?.role === 'company') {
    currentNavItems = companyNavItems;
  }

  const adminDisplayName = user?.name ? user.name : 'أ.د. نادية السيد';
  const adminRoleTitle =
    user?.role === 'department_reviewer'
      ? `مراجع قسم (${user?.department || 'إداري'})`
      : 'مدير إدارة شؤون الخريجين';

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F8FAFC] flex flex-col font-arabic text-slate-800"
      style={{ fontFamily: "'IBM Plex Sans Arabic', 'Cairo', sans-serif" }}
    >
      {/* Top Header Navbar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-sm">
        <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Right side: Mobile Menu + Academy Logo & Title */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden p-2 text-slate-600 hover:text-[#0F203C] rounded-lg hover:bg-slate-100"
            >
              {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link to={isAdmin ? '/admin' : '/'} className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md overflow-hidden p-1">
                <img alt="SADAT logo" src={Logo} className="w-full h-full object-cover rounded-lg" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-sm font-black text-[#0F203C] leading-tight font-cairo">
                  أكاديمية السادات
                </h1>
                <p className="text-[11px] text-slate-500 font-semibold">
                  إدارة شؤون الخريجين
                </p>
              </div>
            </Link>
          </div>

          {/* Center: Global Debounced Search Input with Categorized Results Dropdown */}
          <div ref={searchContainerRef} className="flex-1 max-w-xl mx-2 relative">
            <form onSubmit={handleHeaderSearch} className="relative w-full">
              <input
                type="text"
                value={headerSearchQuery}
                onChange={(e) => setHeaderSearchQuery(e.target.value)}
                onFocus={() => {
                  if (searchResults.totalResults > 0) setIsSearchOpen(true);
                }}
                placeholder={isAdmin ? t('nav_search_adm', 'بحث شامل (أي طالب، كود، شهادة، إخلاء طرف، شركة)...', 'Global search (student, ID, certificate, clearance, company)...') : t('nav_search_stu', 'بحث بالرقم القومي أو كود الطالب...', 'Search by National ID or Student ID...')}
                className="w-full h-10 pr-10 pl-9 rounded-xl text-xs bg-[#F1F5F9] border border-transparent focus:border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F203C]/20 transition-all text-slate-800 placeholder-slate-400"
              />
              <button
                type="submit"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0F203C] transition-colors"
                title="بحث"
              >
                {isSearching ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#0F203C]" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
              </button>
              {headerSearchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setHeaderSearchQuery('');
                    setIsSearchOpen(false);
                  }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full hover:bg-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            {/* Global Search Results Dropdown */}
            {isAdmin && isSearchOpen && headerSearchQuery.trim().length >= 2 && (
              <div className="absolute top-12 right-0 left-0 bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 max-h-[480px] overflow-y-auto divide-y divide-slate-100 text-right animate-in fade-in slide-in-from-top-2 duration-150">
                {/* Header bar */}
                <div className="p-3 bg-slate-50/80 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">نتائج البحث في النظام</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                    {searchResults.totalResults} نتيجة
                  </span>
                </div>

                {isSearching ? (
                  <div className="py-10 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#0F203C]" />
                    <span>جاري البحث في كافة السجلات...</span>
                  </div>
                ) : searchResults.totalResults === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    لم يتم العثور على أي بيانات مطابقة لـ &quot;{headerSearchQuery}&quot;
                  </div>
                ) : (
                  <div className="p-2 space-y-3">
                    {/* 1. Students / Graduates */}
                    {searchResults.students.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                          <GraduationCap className="w-3.5 h-3.5 text-sadat-navy" />
                          <span>الطلاب والخريجون ({searchResults.students.length})</span>
                        </div>
                        <div className="space-y-1 mt-1">
                          {searchResults.students.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => handleSelectResult(st.url)}
                              className="w-full text-right p-2.5 rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-between group border border-transparent hover:border-slate-100"
                            >
                              <div className="flex-1 min-w-0">
                                <div className="font-bold text-xs text-slate-900 group-hover:text-sadat-navy">
                                  {st.title}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {st.subtitle} {st.email ? `• ${st.email}` : ''}
                                </div>
                              </div>
                              <span className="text-[10px] font-mono px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md font-bold shrink-0 mr-2">
                                فتح الملف الأكاديمي
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 2. Certificate Requests */}
                    {searchResults.certificateRequests.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-[11px] font-bold text-slate-400 flex items-center gap-1.5 border-t border-slate-100 pt-2">
                          <FileText className="w-3.5 h-3.5 text-blue-600" />
                          <span>طلبات استخراج الشهادات ({searchResults.certificateRequests.length})</span>
                        </div>
                        <div className="space-y-1 mt-1">
                          {searchResults.certificateRequests.map((req) => (
                            <button
                              key={req.id}
                              type="button"
                              onClick={() => handleSelectResult(req.url)}
                              className="w-full text-right p-2.5 rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-between group"
                            >
                              <div>
                                <div className="font-bold text-xs text-slate-900 group-hover:text-sadat-navy">
                                  {req.title}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5">{req.subtitle}</div>
                              </div>
                              <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-bold shrink-0 mr-2">
                                {req.status}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 3. Clearances */}
                    {searchResults.clearances.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-[11px] font-bold text-slate-400 flex items-center gap-1.5 border-t border-slate-100 pt-2">
                          <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>إخلاء الطرف ({searchResults.clearances.length})</span>
                        </div>
                        <div className="space-y-1 mt-1">
                          {searchResults.clearances.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => handleSelectResult(c.url)}
                              className="w-full text-right p-2.5 rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-between group"
                            >
                              <div>
                                <div className="font-bold text-xs text-slate-900 group-hover:text-sadat-navy">
                                  {c.title}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5">{c.subtitle}</div>
                              </div>
                              <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-bold shrink-0 mr-2">
                                {c.status}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 4. Verifications */}
                    {searchResults.verifications.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-[11px] font-bold text-slate-400 flex items-center gap-1.5 border-t border-slate-100 pt-2">
                          <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                          <span>طلبات التحقق ({searchResults.verifications.length})</span>
                        </div>
                        <div className="space-y-1 mt-1">
                          {searchResults.verifications.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => handleSelectResult(v.url)}
                              className="w-full text-right p-2.5 rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-between group"
                            >
                              <div>
                                <div className="font-bold text-xs text-slate-900 group-hover:text-sadat-navy">
                                  {v.title}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5">{v.subtitle}</div>
                              </div>
                              <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-bold shrink-0 mr-2">
                                {v.status}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 5. Companies */}
                    {searchResults.companies.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-[11px] font-bold text-slate-400 flex items-center gap-1.5 border-t border-slate-100 pt-2">
                          <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                          <span>الشركات والمؤسسات ({searchResults.companies.length})</span>
                        </div>
                        <div className="space-y-1 mt-1">
                          {searchResults.companies.map((comp) => (
                            <button
                              key={comp.id}
                              type="button"
                              onClick={() => handleSelectResult(comp.url)}
                              className="w-full text-right p-2.5 rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-between group"
                            >
                              <div>
                                <div className="font-bold text-xs text-slate-900 group-hover:text-sadat-navy">
                                  {comp.title}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5">{comp.subtitle}</div>
                              </div>
                              <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-bold shrink-0 mr-2">
                                {comp.status}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Footer action */}
                <div className="p-2.5 bg-slate-50/80 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setIsSearchOpen(false);
                      navigate(`/admin/graduates?search=${encodeURIComponent(headerSearchQuery.trim())}`);
                    }}
                    className="text-xs font-bold text-sadat-navy hover:underline inline-flex items-center gap-1.5"
                  >
                    <span>عرض كافة نتائج الطلاب والخريجين</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Left Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Verification fast link (for non-admin or public) */}
            {!isAdmin && (
              <Link
                to="/verify"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F203C] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>{t('hdr_verify', 'التحقق من شهادة', 'Verify Certificate')}</span>
              </Link>
            )}

            {/* Language Switcher */}
            <button
              onClick={toggleLanguage}
              className="px-2.5 py-1.5 text-slate-600 hover:text-[#0F203C] hover:bg-slate-100 rounded-xl transition-colors flex items-center gap-1 text-xs font-bold border border-slate-200"
              title="تغيير اللغة"
            >
              <Globe className="w-3.5 h-3.5 text-slate-500" />
              <span>{language === 'ar' ? 'EN' : 'العربية'}</span>
            </button>

            {/* Notifications Bell */}
            <NotificationBell />

            {/* User Profile Badge */}
            <div className="flex items-center gap-2.5 pr-2 sm:pr-3 border-r border-slate-200">
              <div className="w-9 h-9 rounded-full bg-[#0F203C] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm">
                <User className="w-4 h-4" />
              </div>
              <div className="hidden md:block text-right text-xs">
                <div className="font-bold text-slate-900 leading-tight font-cairo">
                  {adminDisplayName}
                </div>
                <div className="text-[10px] text-slate-500 font-medium">
                  {adminRoleTitle}
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                title="تسجيل الخروج"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Body with Sidebar */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 ${direction === 'rtl' ? 'right-0 border-l' : 'left-0 border-r'} z-30 w-64 md:w-72 bg-white text-slate-800 border-slate-200/80 flex flex-col justify-between transform transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
            isSidebarOpen ? 'translate-x-0' : direction === 'rtl' ? 'translate-x-full lg:translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="flex flex-col flex-1 overflow-y-auto">
            {/* Academic Year Context Chip */}
            <div className="p-4 pb-2">
              <div className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-[#E9F2FF] text-[#1E4A78] text-xs font-bold shadow-xs">
                <Calendar className="w-3.5 h-3.5 text-[#1E4A78]" />
                <span>{t('hdr_ay', 'العام الجامعي ٢٠٢٧/٢٠٢٦', 'Academic Year 2026/2027')}</span>
              </div>
            </div>

            {/* Nav Items */}
            <nav className="flex-1 p-3 space-y-1 text-xs sm:text-sm">
              {currentNavItems.map((item) => {
                const ItemIcon = item.icon;
                const isActive = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setIsSidebarOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium transition-all ${
                      isActive
                        ? 'bg-[#0F203C] text-white shadow-sm font-bold'
                        : 'text-slate-700 hover:bg-slate-100/90 hover:text-[#0F203C]'
                    }`}
                  >
                    <ItemIcon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {user?.role === 'student' && (
              <div className="px-3 pb-3 space-y-1.5 border-t border-slate-100 pt-3">
                <p className="px-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {t('nav_portals_hdr', 'بوابات الطالب', 'Student Portals')}
                </p>
                <button
                  type="button"
                  onClick={() => navigateToCareerPortal(user, profile, token)}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-sadat-navy to-sadat-blue text-white hover:opacity-95 shadow-sm transition-all"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Briefcase className="w-4 h-4 text-amber-300 shrink-0" />
                    <span className="truncate">{t('nav_careers_btn', 'بوابة التوظيف - أكاديمية السادات', 'Sadat Academy Careers Portal')}</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                </button>
                <Link
                  to="/portal"
                  onClick={() => setIsSidebarOpen(false)}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-[#0F203C] transition-colors"
                >
                  <Layers className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{t('navigation.portalSelector')}</span>
                </Link>
              </div>
            )}
          </div>

          {/* Bottom Sidebar Status: Government / SCU API Connection */}
          <div className="p-4 border-t border-slate-100 bg-[#FBFDFE]">
            <div className="flex items-start gap-2.5">
              <div className="w-2.5 h-2.5 rounded-full bg-sky-500 animate-pulse mt-1 shrink-0" />
              <div className="text-start">
                <p className="text-xs font-bold text-slate-800 leading-tight">
                  {t('nav_gov_link', 'الربط الشبكي الحكومي', 'Government Network Link')}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {t('nav_scu_conn', 'متصل بنظام المجلس الأعلى للجامعات', 'Connected to Supreme Council of Universities')}
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Sidebar Overlay on mobile */}
        {isSidebarOpen && (
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-20 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          <Outlet />
        </main>
      </div>

      {/* Student AI Assistant Chatbot */}
      {user?.role === 'student' && <GraduatesAssistantChat />}
    </div>
  );
};


