import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  Upload,
  FileText,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  Info,
} from 'lucide-react';

const DOCUMENT_TYPES = [
  { value: 'national_id', label: 'بطاقة الرقم القومي (الوجهان معاً)' },
  { value: 'clearance_receipt', label: 'إيصال سداد رسوم إخلاء الطرف / الخزينة' },
  { value: 'military_service', label: 'شهادة أداء التربية العسكرية أو الموقف التجنيدي' },
  { value: 'personal_photo', label: 'صورة شخصية حديثة بخلفية بيضاء' },
  { value: 'birth_certificate', label: 'شهادة الميلاد المميكنة حديثة' },
  { value: 'high_school_cert', label: 'أصل شهادة الثانوية العامة / المعادلة' },
  { value: 'power_of_attorney', label: 'توكيل رسمي موثق بالشهر العقاري' },
  { value: 'correction_evidence', label: 'مستند ثبوتي مؤيد لطلب تصحيح البيانات' },
  { value: 'other', label: 'مستند رسمي إضافي آخر' },
];

const UPLOAD_REASONS = [
  'إخلاء الطرف - شؤون الطلاب',
  'إخلاء الطرف - الحسابات والخزينة',
  'إخلاء الطرف - المكتبة المركزية',
  'إخلاء الطرف - التربية العسكرية',
  'استخراج شهادة تخرج / تقديرات',
  'طلب توكيل استلام شهادة',
  'طلب تصحيح بيانات أكاديمية',
];

export const DocumentUploadCenter: React.FC = () => {
  const [documents, setDocuments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form state
  const [documentType, setDocumentType] = useState('clearance_receipt');
  const [title, setTitle] = useState('');
  const [selectedReason, setSelectedReason] = useState(UPLOAD_REASONS[1]);
  const [customReason, setCustomReason] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchDocuments = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/documents/my');
      if (res.data.success) {
        setDocuments(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      if (!title) {
        // Auto set title based on doc type
        const match = DOCUMENT_TYPES.find((d) => d.value === documentType);
        setTitle(match ? match.label : file.name);
      }
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMsg('يرجى اختيار ملف لرفعه');
      return;
    }

    setSuccessMsg(null);
    setErrorMsg(null);
    setIsUploading(true);

    const resolvedReason =
      selectedReason === 'custom' ? customReason.trim() : selectedReason;

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('documentType', documentType);
    formData.append('title', title || selectedFile.name);
    if (resolvedReason) {
      formData.append('uploadReason', resolvedReason);
    }

    try {
      const res = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success) {
        setSuccessMsg('تم رفع المستند بنجاح وهو الآن قيد المراجعة الإدارية.');
        setSelectedFile(null);
        setTitle('');
        setCustomReason('');
        fetchDocuments();
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'فشل رفع المستند. يرجى التأكد من الصيغة والحجم.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (docId: string) => {
    if (!window.confirm('هل أنت متأكد من رغبتك في حذف هذا المستند؟')) return;

    try {
      const res = await api.delete(`/documents/${docId}`);
      if (res.data.success) {
        setDocuments((prev) => prev.filter((d) => d._id !== docId));
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'لا يمكن حذف المستند');
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            مركز رفع المستندات والمسوغات الرسمية
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            رفع ومتابعة اعتماد الوثائق المطلوبة لإخلاء الطرف واستخراج شهادات التخرج
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload Form Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit space-y-4">
          <h3 className="text-base font-bold text-sadat-navy flex items-center gap-2 pb-3 border-b border-slate-100">
            <Upload className="w-5 h-5 text-sadat-blue" />
            <span>رفع مستند رسمي جديد</span>
          </h3>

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

          <form onSubmit={handleUpload} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">نوع المستند</label>
              <select
                value={documentType}
                onChange={(e) => {
                  setDocumentType(e.target.value);
                  const match = DOCUMENT_TYPES.find((d) => d.value === e.target.value);
                  if (match) setTitle(match.label);
                }}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
              >
                {DOCUMENT_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">عنوان / وصف المستند</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: إيصال سداد الخزينة رقم 4820"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                سبب رفع المستند (لتسهيل المراجعة الإدارية)
              </label>
              <select
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
              >
                {UPLOAD_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
                <option value="custom">سبب آخر (كتابة سبب مخصص)</option>
              </select>

              {selectedReason === 'custom' && (
                <textarea
                  rows={2}
                  required
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="اكتب السبب الذي ترفع هذا المستند من أجله..."
                  className="mt-2 w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 resize-none"
                />
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">ملف المستند</label>
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center hover:bg-slate-50 transition-colors">
                <input
                  type="file"
                  id="doc-file-input"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="doc-file-input"
                  className="cursor-pointer flex flex-col items-center gap-1.5"
                >
                  <FileText className="w-8 h-8 text-slate-400" />
                  <span className="font-bold text-sadat-navy text-xs">
                    {selectedFile ? selectedFile.name : 'انقر لاختيار ملف من جهازك'}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    الصيغ المسموحة: PDF, PNG, JPG (الحد الأقصى 10 ميجابايت)
                  </span>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={isUploading || !selectedFile}
              className="w-full py-2.5 px-4 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isUploading ? (
                <span>جاري الرفع والتحقق...</span>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>رفع المستند للاعتماد</span>
                </>
              )}
            </button>
          </form>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500 space-y-1">
            <span className="font-bold text-slate-700 block flex items-center gap-1">
              <Info className="w-3.5 h-3.5 text-sadat-blue" />
              <span>ملاحظة أمنية:</span>
            </span>
            <p>
              يتم حفظ الملفات على خوادم الأكاديمية الآمنة مع تسجيل بيانات الرافع والوقت في سجل التدقيق الإداري.
            </p>
          </div>
        </div>

        {/* Uploaded Documents List */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <div>
              <h3 className="text-base font-bold text-sadat-navy">سجل المستندات المرفوعة</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                متابعة حالة المراجعة الإدارية وملاحظات مسؤولي الخريجين
              </p>
            </div>
            <span className="text-xs bg-slate-100 text-slate-700 font-bold px-2.5 py-1 rounded-full">
              {documents.length} مستند
            </span>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-slate-400 text-xs">جاري تحميل المستندات...</div>
          ) : documents.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <FileCheck className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm font-semibold">لم تقم برفع أي مستندات بعد</p>
              <p className="text-xs mt-1 text-slate-400">
                استخدم النموذج الجانبي لرفع إيصال سداد إخلاء الطرف أو بطاقة الرقم القومي
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {documents.map((doc) => (
                <div
                  key={doc._id}
                  className={`p-4 rounded-xl border transition-all ${
                    doc.reviewStatus === 'approved'
                      ? 'border-green-200 bg-green-50/20'
                      : doc.reviewStatus === 'rejected'
                      ? 'border-rose-200 bg-rose-50/20'
                      : 'border-slate-200 bg-slate-50/30'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-sadat-navy">{doc.title}</span>
                        <StatusBadge status={doc.reviewStatus} size="sm" />
                      </div>
                      {doc.uploadReason && (
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sadat-blue bg-sky-50 border border-sky-200/80 px-2.5 py-0.5 rounded-lg">
                          <span>سبب الرفع:</span>
                          <span>{doc.uploadReason}</span>
                        </div>
                      )}
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span>الملف: <span className="font-mono text-slate-700">{doc.originalFileName}</span></span>
                        <span>الحجم: {formatSize(doc.sizeBytes)}</span>
                        <span>تاريخ الرفع: {new Date(doc.createdAt).toLocaleDateString('ar-EG')}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-sadat-navy bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors shadow-sm"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-sadat-blue" />
                        <span>معاينة المستند</span>
                      </a>

                      {doc.reviewStatus !== 'approved' && (
                        <button
                          onClick={() => handleDelete(doc._id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="حذف المستند"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Review comment block */}
                  {doc.reviewComment && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200/60 text-xs">
                      <span className="font-bold text-slate-700 block mb-0.5">
                        ملاحظة الإدارة ({doc.reviewedByName || 'مسؤول الاعتماد'}):
                      </span>
                      <p className="text-slate-600 font-medium">{doc.reviewComment}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

