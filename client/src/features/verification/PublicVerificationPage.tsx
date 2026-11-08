import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  GraduationCap,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  ExternalLink,
  Award,
  ArrowRight,
} from 'lucide-react';

export const PublicVerificationPage: React.FC = () => {
  const { serialNumber: urlSerial } = useParams<{ serialNumber?: string }>();
  const [serialInput, setSerialInput] = useState(urlSerial || 'SADAT-2024-ADM-88F4A1');
  const [result, setResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const performLookup = async (serial: string) => {
    if (!serial.trim()) return;
    setIsLoading(true);
    setErrorMessage(null);
    setResult(null);

    try {
      const res = await api.get(`/verification/public/${serial.trim().toUpperCase()}`);
      setResult(res.data);
    } catch (err: any) {
      if (err.response?.data) {
        setResult(err.response.data);
      } else {
        setErrorMessage('تعذر الاتصال بخادم التحقق المركزي للأكاديمية.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (urlSerial) {
      setSerialInput(urlSerial);
      performLookup(urlSerial);
    }
  }, [urlSerial]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(serialInput);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-arabic">
      {/* Top Banner */}
      <header className="bg-sadat-navy text-white shadow-md border-b border-slate-700">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sadat-navyDark flex items-center justify-center text-amber-300 ring-2 ring-amber-400/20">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-white">أكاديمية السادات للعلوم الإدارية</h1>
              <p className="text-[11px] text-slate-300">بوابة التحقق الإلكتروني من صحة الشهادات الرسمية</p>
            </div>
          </Link>

          <Link
            to="/login"
            className="text-xs font-bold text-slate-200 hover:text-white bg-white/10 hover:bg-white/20 px-3.5 py-1.5 rounded-xl transition-colors"
          >
            تسجيل دخول المنظومة
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-8 space-y-6">
        {/* Search Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-2 ring-4 ring-emerald-50">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-sadat-navy tracking-tight">
              الاستعلام والتحقق من صحة شهادة التخرج
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              أدخل الرقم التسلسلي المطبوع أسفل الشهادة أو الممسوح عبر رمز الاستجابة السريع (QR Code)
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 pt-2">
            <div className="relative">
              <input
                type="text"
                required
                value={serialInput}
                onChange={(e) => setSerialInput(e.target.value)}
                placeholder="مثال: SADAT-2024-ADM-88F4A1"
                className="w-full p-3.5 pr-12 rounded-xl border-2 border-slate-300 focus:border-sadat-navy focus:ring-2 focus:ring-sadat-navy/20 outline-none text-slate-900 font-mono font-bold tracking-wider text-sm sm:text-base text-center"
              />
              <Search className="w-5 h-5 text-slate-400 absolute right-4 top-4" />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 text-sm disabled:opacity-50"
            >
              {isLoading ? (
                <span>جاري مطابقة السجلات المركزية...</span>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>التحقق الفوري من صحة الشهادة</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Verification Result Display */}
        {result && (
          <div className="space-y-4 animate-in fade-in duration-300">
            {result.status === 'valid' && result.data?.isAuthentic ? (
              /* Valid Certificate */
              <div className="bg-white rounded-2xl border-2 border-emerald-500 shadow-lg overflow-hidden">
                <div className="bg-emerald-600 text-white p-6 text-center space-y-1">
                  <div className="w-12 h-12 rounded-full bg-white text-emerald-600 flex items-center justify-center mx-auto mb-2 shadow-inner">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-black">شهادة معتمدة ومطابقة رسمياً بالسجلات</h3>
                  <p className="text-xs text-emerald-100">
                    أكاديمية السادات للعلوم الإدارية — الإدارة العامة لشؤون الخريجين والشهادات
                  </p>
                </div>

                <div className="p-6 space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-slate-400 block mb-0.5">الرقم التسلسلي المعتمد:</span>
                      <span className="font-mono font-bold text-sadat-navy text-sm">
                        {result.data.serialNumber}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">نوع الشهادة:</span>
                      <span className="font-bold text-slate-800">
                        {result.data.certificateTitleAr}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">اسم الخريج (بالعربية):</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {result.data.studentNameAr}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">Graduate Full Name (English):</span>
                      <span className="font-bold text-slate-900 text-sm font-sans">
                        {result.data.studentNameEn}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">الكلية المانحة:</span>
                      <span className="font-bold text-slate-800">
                        {result.data.facultyAr}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">التخصص / القسم:</span>
                      <span className="font-bold text-slate-800">
                        {result.data.specializationAr}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">سنة ودور التخرج:</span>
                      <span className="font-bold text-slate-800">
                        دور {result.data.graduationRound} {result.data.graduationYear}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">التقدير العام التراكمي:</span>
                      <span className="font-bold text-emerald-800 text-sm">
                        {result.data.gradeEquivalentAr}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">تاريخ الإصدار:</span>
                      <span className="font-bold text-slate-700">
                        {new Date(result.data.issueDate).toLocaleDateString('ar-EG', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">سلطة الاعتماد:</span>
                      <span className="font-bold text-slate-700">
                        {result.data.issuingAuthority}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500 text-center">
                    تم إنشاء هذا البيان الإلكتروني مباشرة عبر منظومة التحقق الرقمي لأكاديمية السادات للعلوم الإدارية ولا يحتاج لتوقيع يدوي.
                  </div>
                </div>
              </div>
            ) : result.status === 'revoked' ? (
              /* Revoked Certificate */
              <div className="bg-white rounded-2xl border-2 border-rose-500 shadow-lg p-6 space-y-3">
                <div className="flex items-center gap-3 text-rose-700">
                  <XCircle className="w-8 h-8 shrink-0" />
                  <div>
                    <h3 className="text-lg font-black">تحذير رسمي: هذه الشهادة ملغاة إدارياً</h3>
                    <p className="text-xs text-rose-600 mt-0.5">
                      تم سحب أو إلغاء هذه الشهادة رسمياً ولا يعتد بها لدى أي جهة حكومية أو خاصة.
                    </p>
                  </div>
                </div>
                <div className="bg-rose-50 p-4 rounded-xl border border-rose-200 text-xs text-rose-900 space-y-1">
                  <div>الرقم التسلسلي: <strong className="font-mono">{result.data?.serialNumber}</strong></div>
                  <div>سبب الإلغاء المسجل: <strong>{result.data?.revocationReason || 'قرار إداري'}</strong></div>
                </div>
              </div>
            ) : result.status === 'superseded' ? (
              /* Superseded Certificate */
              <div className="bg-white rounded-2xl border-2 border-purple-400 shadow-lg p-6 space-y-3">
                <div className="flex items-center gap-3 text-purple-800">
                  <AlertTriangle className="w-8 h-8 shrink-0" />
                  <div>
                    <h3 className="text-lg font-black">الشهادة مستبدلة بنسخة أحدث</h3>
                    <p className="text-xs text-purple-600 mt-0.5">
                      تم إصدار نسخة أحدث ومحدثة لهذه الشهادة. يرجى مراجعة إدارة شؤون الخريجين أو طلب النسخة الأحدث.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              /* Not Found */
              <div className="bg-white rounded-2xl border-2 border-slate-300 shadow-md p-6 space-y-3 text-center">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-2">
                  <XCircle className="w-7 h-7" />
                </div>
                <h3 className="text-base font-bold text-slate-800">الشهادة غير مقيدة أو غير صحيحة</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  الرقم التسلسلي المدخل ({serialInput}) غير مسجل بقاعدة بيانات شهادات الخريجين الرسمية بأكاديمية السادات للعلوم الإدارية.
                </p>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        أكاديمية السادات للعلوم الإدارية — جمهورية مصر العربية © 2026
      </footer>
    </div>
  );
};
