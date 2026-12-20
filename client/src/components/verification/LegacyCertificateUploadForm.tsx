import React, { useState } from 'react';
import api from '../../services/api';
import {
  UploadCloud,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Send,
  X,
} from 'lucide-react';

interface LegacyCertificateUploadFormProps {
  mode: 'public' | 'company';
  onSuccess: (responseData: any) => void;
}

const FACULTIES = [
  'كلية العلوم الإدارية',
  'كلية الحاسبات والمعلومات',
  'كلية اللغات والترجمة',
  'كلية الإدارة (النظام القديم)',
  'أخرى / برنامج خاص',
];

const GRADES = [
  'امتياز مع مرتبة الشرف',
  'امتياز',
  'جيد جداً مع مرتبة الشرف',
  'جيد جداً',
  'جيد',
  'مقبول',
];

const CERT_TYPES = [
  { value: 'graduation_certificate_ar', label: 'شهادة تخرج ورقية أصلية (بالعربية)' },
  { value: 'graduation_certificate_en', label: 'شهادة تخرج أصلية (بالإنجليزية)' },
  { value: 'detailed_transcript', label: 'بيان درجات وتقديرات (Transcript)' },
  { value: 'temporary_certificate', label: 'إفادة تخرج مؤقتة' },
];

export const LegacyCertificateUploadForm: React.FC<LegacyCertificateUploadFormProps> = ({
  mode,
  onSuccess,
}) => {
  const [certificateFile, setCertificateFile] = useState<File | null>(null);
  const [graduateFullNameAr, setGraduateFullNameAr] = useState('');
  const [graduateFullNameEn, setGraduateFullNameEn] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [faculty, setFaculty] = useState('كلية العلوم الإدارية');
  const [department, setDepartment] = useState('');
  const [graduationYear, setGraduationYear] = useState('2005');
  const [graduationRound, setGraduationRound] = useState('may');
  const [gradeEquivalent, setGradeEquivalent] = useState('جيد جداً');
  const [certificateType, setCertificateType] = useState('graduation_certificate_ar');
  const [paperCertificateNumber, setPaperCertificateNumber] = useState('');
  const [issueDateOnPaper, setIssueDateOnPaper] = useState('');
  const [purpose, setPurpose] = useState('');

  // Public requester contact info
  const [requesterName, setRequesterName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [requesterEmail, setRequesterEmail] = useState('');
  const [requesterPhone, setRequesterPhone] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('حجم الملف يتجاوز الحد الأقصى المسموح به (10 ميجابايت).');
      return;
    }
    setErrorMsg(null);
    setCertificateFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!certificateFile) {
      setErrorMsg('يرجى إرفاق صورة أو ملف PDF واضح للشهادة القديمة أولاً.');
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('certificateFile', certificateFile);
      formData.append('graduateFullNameAr', graduateFullNameAr);
      if (graduateFullNameEn) formData.append('graduateFullNameEn', graduateFullNameEn);
      if (nationalId) formData.append('nationalId', nationalId);
      if (studentCode) formData.append('studentCode', studentCode);
      formData.append('faculty', faculty);
      formData.append('department', department);
      formData.append('graduationYear', graduationYear);
      formData.append('graduationRound', graduationRound);
      formData.append('gradeEquivalent', gradeEquivalent);
      formData.append('certificateType', certificateType);
      if (paperCertificateNumber) formData.append('paperCertificateNumber', paperCertificateNumber);
      if (issueDateOnPaper) formData.append('issueDateOnPaper', issueDateOnPaper);
      formData.append('purpose', purpose);

      if (mode === 'public') {
        formData.append('requesterName', requesterName);
        if (organizationName) formData.append('organizationName', organizationName);
        if (requesterEmail) formData.append('requesterEmail', requesterEmail);
        if (requesterPhone) formData.append('requesterPhone', requesterPhone);
      }

      const endpoint =
        mode === 'company'
          ? '/verification/company/legacy-request'
          : '/verification/public/legacy-request';

      const res = await api.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success) {
        onSuccess(res.data.data);
      }
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.message || 'حدث خطأ أثناء رفع الشهادة القديمة. يرجى مراجعة الحقول والمحاولة مجدداً.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 text-xs" dir="rtl">
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-950 leading-relaxed">
        <strong className="block mb-1 text-sm">التحقق اليدوي للشهادات الورقية القديمة (الأرشيف):</strong>
        للشهادات الصادرة قبل تطبيق منظومة السيريال الرقمي ورمز QR، يمكنك رفع صورة ضوئية واضحة للشهادة وإدخال بياناتها ليقوم فريق إدارة شؤون الخريجين بمطابقتها مع الأرشيف الورقي واعتمادها يدوياً.
      </div>

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center gap-2 font-semibold">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Certificate File Upload */}
      <div>
        <label className="block font-bold text-slate-700 mb-1.5">
          1. صورة أو ملف الشهادة القديمة (PDF / JPG / PNG / WEBP — بحد أقصى 10MB) *
        </label>
        {!certificateFile ? (
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-sadat-navy rounded-xl p-6 cursor-pointer bg-slate-50/70 hover:bg-slate-100/70 transition-colors">
            <UploadCloud className="w-8 h-8 text-sadat-navy mb-2" />
            <span className="font-bold text-slate-700">اضغط لاختيار ملف الشهادة من جهازك</span>
            <span className="text-[11px] text-slate-400 mt-1">تأكد من وضوح الأختام وتوقيع عميد الكلية والبيانات</span>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        ) : (
          <div className="flex items-center justify-between p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl">
            <div className="flex items-center gap-2.5 min-w-0">
              <FileText className="w-5 h-5 text-emerald-700 shrink-0" />
              <div className="truncate">
                <p className="font-bold text-emerald-900 truncate">{certificateFile.name}</p>
                <p className="text-[11px] text-emerald-700">
                  {(certificateFile.size / 1024).toFixed(1)} KB — جاهز للإرفاق
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCertificateFile(null)}
              className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-white transition-colors"
              title="إزالة الملف"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Graduate Data on Certificate */}
      <div className="space-y-3 pt-2 border-t border-slate-100">
        <h4 className="font-extrabold text-sm text-sadat-navy">2. البيانات الأكاديمية المدونة بالشهادة</h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">اسم الخريج الكامل (بالعربية) *</label>
            <input
              type="text"
              required
              value={graduateFullNameAr}
              onChange={(e) => setGraduateFullNameAr(e.target.value)}
              placeholder="مثال: طارق محمد عبد الحميد الشناوي"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">الاسم بالإنجليزية (إن وجد)</label>
            <input
              type="text"
              value={graduateFullNameEn}
              onChange={(e) => setGraduateFullNameEn(e.target.value)}
              placeholder="Tarek Mohamed Abdelhamid"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 font-sans"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">الكلية *</label>
            <select
              value={faculty}
              onChange={(e) => setFaculty(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none bg-white text-slate-900"
            >
              {FACULTIES.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">التخصص / الشعبة / القسم *</label>
            <input
              type="text"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="مثال: إدارة الأعمال / محاسبة / نظم معلومات"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">سنة التخرج *</label>
            <input
              type="number"
              required
              min={1970}
              max={new Date().getFullYear() + 1}
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">دور التخرج</label>
            <select
              value={graduationRound}
              onChange={(e) => setGraduationRound(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none bg-white text-slate-900"
            >
              <option value="may">دور مايو (ربيع)</option>
              <option value="september">دور سبتمبر (صيفي)</option>
              <option value="january">دور يناير (خريف)</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">التقدير العام *</label>
            <select
              value={gradeEquivalent}
              onChange={(e) => setGradeEquivalent(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none bg-white text-slate-900"
            >
              {GRADES.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">نوع الوثيقة المرفوعة *</label>
            <select
              value={certificateType}
              onChange={(e) => setCertificateType(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none bg-white text-slate-900"
            >
              {CERT_TYPES.map((ct) => (
                <option key={ct.value} value={ct.value}>{ct.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">رقم السجل / القيد الورقي بالشهادة (إن وجد)</label>
            <input
              type="text"
              value={paperCertificateNumber}
              onChange={(e) => setPaperCertificateNumber(e.target.value)}
              placeholder="مثال: ARCH-2005-4412"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">الرقم القومي أو الكود الجامعي (لتسريع المطابقة)</label>
            <input
              type="text"
              value={nationalId || studentCode}
              onChange={(e) => {
                const val = e.target.value;
                if (/^\d+$/.test(val)) {
                  setNationalId(val);
                  setStudentCode('');
                } else {
                  setStudentCode(val);
                  setNationalId('');
                }
              }}
              placeholder="الرقم القومي (14 رقم) أو الكود الجامعي"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">تاريخ التحرير المدون بالشهادة (اختياري)</label>
            <input
              type="text"
              value={issueDateOnPaper}
              onChange={(e) => setIssueDateOnPaper(e.target.value)}
              placeholder="مثال: 15/07/2005"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">الغرض من طلب التحقق *</label>
            <input
              type="text"
              required
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="مثال: مسوغات التعيين / معادلة / توثيق خارجية"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
            />
          </div>
        </div>
      </div>

      {/* Requester Info (for Public mode) */}
      {mode === 'public' && (
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <h4 className="font-extrabold text-sm text-sadat-navy">3. بيانات مقدم الطلب أو جهة الاستعلام</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">اسم مقدم الطلب / المسؤول *</label>
              <input
                type="text"
                required
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                placeholder="الاسم الكامل"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">اسم الشركة / الجهة (إن وجدت)</label>
              <input
                type="text"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="مثال: شركة النيل القابضة"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">البريد الإلكتروني للتواصل *</label>
              <input
                type="email"
                required={!requesterPhone}
                value={requesterEmail}
                onChange={(e) => setRequesterEmail(e.target.value)}
                placeholder="hr@company.com"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 font-sans"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">رقم الهاتف</label>
              <input
                type="tel"
                value={requesterPhone}
                onChange={(e) => setRequesterPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 font-mono"
              />
            </div>
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-3.5 px-4 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 text-sm disabled:opacity-50"
      >
        {isSubmitting ? (
          <span>جاري رفع الشهادة وإحالة الطلب للمراجعة...</span>
        ) : (
          <>
            <Send className="w-4 h-4 text-amber-300" />
            <span>إرسال الشهادة والبيانات للمراجعة والاعتماد الإداري</span>
          </>
        )}
      </button>
    </form>
  );
};
