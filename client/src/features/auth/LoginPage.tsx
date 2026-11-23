import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { GraduationCap, Lock, Mail, AlertCircle, ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import Logo from "../../assets/logo.jpg"

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  const [username, setUsername] = useState('STD-2024-001');
  const [password, setPassword] = useState('Student@123456');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isExpired = searchParams.get('expired') === '1';

  const handleQuickDemoSelect = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await api.post('/auth/login', { username, password });
      if (res.data.success) {
        const { token, user, profile } = res.data.data;
        login(token, user, profile);

        // Redirect according to role
        if (user.role === 'admin' || user.role === 'department_reviewer') {
          navigate('/admin');
        } else if (user.role === 'company') {
          navigate('/company');
        } else {
          navigate('/student');
        }
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message || 'فشل تسجيل الدخول. يرجى التأكد من صحة البيانات.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-arabic">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        {/* Academy Branding Emblem */}
        <div className="mx-auto w-32 h-32 rounded-full flex items-center justify-center text-white shadow-lg mb-4 ring-4 ring-sadat-navy/10">
          <img alt="SADAT logo" src={Logo} className="object-contain rounded-full p-0 m-0"/>
        </div>
        <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
          أكاديمية السادات للعلوم الإدارية
        </h2>
        <p className="mt-1 text-sm font-semibold text-slate-600">
          منظومة الخدمات الرقمية لإدارة شؤون الخريجين
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl">
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/50 sm:rounded-2xl sm:px-10 border border-slate-200">
          {/* Notice for session expired */}
          {isExpired && (
            <div className="mb-6 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>انتهت صلاحية جلسة العمل. يرجى تسجيل الدخول مرة أخرى.</span>
            </div>
          )}

          {/* Quick Demo Credentials Tabs */}
          <div className="mb-6 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <p className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-sadat-blue" />
              <span>حسابات تجريبية سريعة (انقر للملء الفوري):</span>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => handleQuickDemoSelect('STD-2024-001', 'Student@123456')}
                className={`p-2 rounded-lg text-right border transition-all ${
                  username === 'STD-2024-001'
                    ? 'bg-sadat-navy text-white border-sadat-navy font-bold'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
                }`}
              >
                <div className="font-bold">خريج معتمد (أحمد)</div>
                <div className="text-[10px] opacity-80">إخلاء طرف مكتمل وشهادة صادرة</div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoSelect('sara.khaled@sadat.edu.eg', 'Student@123456')}
                className={`p-2 rounded-lg text-right border transition-all ${
                  username === 'sara.khaled@sadat.edu.eg'
                    ? 'bg-sadat-navy text-white border-sadat-navy font-bold'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
                }`}
              >
                <div className="font-bold">خريجة قيد الإجراء (سارة)</div>
                <div className="text-[10px] opacity-80">مطلوب إجراء بالحسابات</div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoSelect('admin@sadat.edu.eg', 'Admin@123456')}
                className={`p-2 rounded-lg text-right border transition-all ${
                  username === 'admin@sadat.edu.eg'
                    ? 'bg-sadat-navy text-white border-sadat-navy font-bold'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
                }`}
              >
                <div className="font-bold">مدير شؤون الخريجين</div>
                <div className="text-[10px] opacity-80">صلاحيات إدارية كاملة</div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoSelect('reviewer.finance@sadat.edu.eg', 'Reviewer@123456')}
                className={`p-2 rounded-lg text-right border transition-all ${
                  username === 'reviewer.finance@sadat.edu.eg'
                    ? 'bg-sadat-navy text-white border-sadat-navy font-bold'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
                }`}
              >
                <div className="font-bold">مراجع الحسابات والخزينة</div>
                <div className="text-[10px] opacity-80">صلاحية إخلاء طرف مالية</div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoSelect('reviewer.student@sadat.edu.eg', 'Reviewer@123456')}
                className={`p-2 rounded-lg text-right border transition-all ${
                  username === 'reviewer.student@sadat.edu.eg'
                    ? 'bg-sadat-navy text-white border-sadat-navy font-bold'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
                }`}
              >
                <div className="font-bold">مراجع شؤون الطلاب</div>
                <div className="text-[10px] opacity-80">مراجعة الامتحانات والدرجات</div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoSelect('hr@vodafone-eg.com', 'Company@123456')}
                className={`p-2 rounded-lg text-right border transition-all ${
                  username === 'hr@vodafone-eg.com'
                    ? 'bg-sadat-navy text-white border-sadat-navy font-bold'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
                }`}
              >
                <div className="font-bold">جهة عمل (Vodafone HR)</div>
                <div className="text-[10px] opacity-80">تحقق الشركات والتوظيف</div>
              </button>
            </div>
          </div>

          {/* Form */}
          <form className="space-y-4" onSubmit={handleSubmit}>
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                البريد الإلكتروني أو الرقم الأكاديمي (Student ID)
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="h-5 w-5" />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="مثال: STD-2024-001 أو البريد الرسمي"
                  className="block w-full pr-10 pl-3 py-2.5 sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-sadat-navy focus:border-sadat-navy outline-none text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                كلمة المرور الرسمية
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pr-10 pl-3 py-2.5 sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-sadat-navy focus:border-sadat-navy outline-none text-slate-900"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-sadat-navy hover:bg-sadat-navyDark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sadat-navy transition-all disabled:opacity-50"
              >
                {isLoading ? (
                  <span>جاري تسجيل الدخول...</span>
                ) : (
                  <>
                    <span>تسجيل الدخول إلى البوابة</span>
                    <ArrowLeft className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Public Verification Link */}
          <div className="mt-6 pt-6 border-t border-slate-200 text-center">
            <p className="text-xs text-slate-500 mb-2">
              هل أنت جهة عمل أو طالب ترغب في التحقق الفوري من صحة شهادة؟
            </p>
            <Link
              to="/verify"
              className="inline-flex items-center gap-2 text-xs font-bold text-sadat-navy hover:text-sadat-blue hover:underline bg-slate-50 px-4 py-2 rounded-xl border border-slate-200"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>الاستعلام السريع والتحقق من الشهادات برقم السيريال أو QR</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

