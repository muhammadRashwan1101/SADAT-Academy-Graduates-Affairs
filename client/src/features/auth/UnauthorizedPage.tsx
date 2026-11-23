import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert, ArrowRight, LogOut } from 'lucide-react';

export const UnauthorizedPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getDefaultHome = () => {
    if (user?.role === 'admin' || user?.role === 'department_reviewer') return '/admin';
    if (user?.role === 'company') return '/company';
    return '/student';
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center items-center px-4 font-arabic text-center">
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xl max-w-md w-full space-y-4">
        <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <h2 className="text-xl font-bold text-slate-900">
          غير مصرح بالدخول (Access Denied)
        </h2>

        <p className="text-xs text-slate-600 leading-relaxed">
          عذراً، دورك الحالي (<span className="font-bold text-sadat-navy">{user?.role}</span>) غير مصرح له بالوصول إلى هذا القسم من المنظومة.
        </p>

        <div className="pt-4 flex flex-col sm:flex-row gap-2 justify-center">
          <Link
            to={getDefaultHome()}
            className="px-4 py-2 bg-sadat-navy text-white text-xs font-bold rounded-xl hover:bg-sadat-navyDark transition-colors flex items-center justify-center gap-1.5"
          >
            <span>العودة لصفحتك الرئيسية</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <button
            onClick={handleLogout}
            className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </div>
    </div>
  );
};

