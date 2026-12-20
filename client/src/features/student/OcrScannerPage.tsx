import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import {
  ScanLine,
  Upload,
  CheckCircle2,
  AlertTriangle,
  FileCheck2,
  Loader2,
  ShieldAlert,
  Clock,
} from 'lucide-react';

interface OcrDiagnostics {
  tesseract_available?: boolean;
  arabic_available?: boolean;
  llm_fallback_configured?: boolean;
  error?: string;
}

interface OcrScanRecord {
  _id: string;
  docType: 'english_certificate' | 'arabic_certificate' | 'arabic_transcript' | 'english_transcript';
  originalFilename: string;
  extractionSource: string;
  rawExtracted: Record<string, any>;
  correctedData: Record<string, any>;
  issues: string[];
  reviewStatus: 'extracted' | 'needs_review' | 'student_corrected' | 'confirmed';
  verifiedByInstitution: boolean;
  rawText: string;
  createdAt: string;
}

const DOC_TYPES = [
  { value: 'english_certificate', ar: 'شهادة تخرج (إنجليزي)', en: 'English Graduation Certificate' },
  { value: 'arabic_certificate', ar: 'شهادة تخرج (عربي)', en: 'Arabic Graduation Certificate' },
  { value: 'english_transcript', ar: 'بيان درجات أكاديمي (إنجليزي)', en: 'English Academic Transcript' },
  { value: 'arabic_transcript', ar: 'بيان درجات أكاديمي (عربي)', en: 'Arabic Academic Transcript' },
] as const;

export const OcrScannerPage: React.FC = () => {
  const { t } = useLanguage();
  const [diag, setDiag] = useState<OcrDiagnostics>({});
  const [scans, setScans] = useState<OcrScanRecord[]>([]);
  const [activeScan, setActiveScan] = useState<OcrScanRecord | null>(null);
  const [editData, setEditData] = useState<Record<string, any>>({});

  const [docType, setDocType] = useState<string>('english_certificate');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [statusRes, scansRes] = await Promise.all([
        api.get('/ocr/status'),
        api.get('/ocr/scans'),
      ]);
      if (statusRes.data?.success) setDiag(statusRes.data.data || {});
      if (scansRes.data?.success) {
        const list: OcrScanRecord[] = scansRes.data.data || [];
        setScans(list);
        if (list.length > 0 && !activeScan) {
          setActiveScan(list[0]);
          setEditData(JSON.parse(JSON.stringify(list[0].correctedData || list[0].rawExtracted || {})));
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err.message || 'Failed to load OCR scanner');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const selectScan = (scan: OcrScanRecord) => {
    setActiveScan(scan);
    setEditData(JSON.parse(JSON.stringify(scan.correctedData || scan.rawExtracted || {})));
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!selectedFile) {
      setErrorMsg(t('ocrNoFile', 'يرجى اختيار صورة شهادة أو بيان درجات أولاً.', 'Please select a certificate or transcript image first.'));
      return;
    }

    try {
      setIsExtracting(true);
      const fileBase64 = await fileToBase64(selectedFile);
      const res = await api.post('/ocr/extract', {
        docType,
        filename: selectedFile.name,
        mimeType: selectedFile.type || (selectedFile.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
        fileBase64,
        useLlmFallback: true,
      });
      if (res.data?.success && res.data.data) {
        const created: OcrScanRecord = res.data.data;
        setScans((prev) => [created, ...prev]);
        selectScan(created);
        setSelectedFile(null);
        setSuccessMsg(
          t(
            'ocrExtractedOk',
            'تم استخراج البيانات بنجاح. يرجى مراجعة الحقول وتأكيدها أدناه.',
            'Extraction complete. Please review and confirm the extracted fields below.'
          )
        );
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err.message || 'OCR extraction failed');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleSaveReview = async (reviewStatus: 'student_corrected' | 'confirmed') => {
    if (!activeScan) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      setIsSaving(true);
      const res = await api.put(`/ocr/scans/${activeScan._id}/review`, {
        correctedData: editData,
        reviewStatus,
      });
      if (res.data?.success && res.data.data) {
        const updated: OcrScanRecord = res.data.data;
        setScans((prev) => prev.map((s) => (s._id === updated._id ? updated : s)));
        selectScan(updated);
        setSuccessMsg(
          reviewStatus === 'confirmed'
            ? t('ocrConfirmedMsg', 'تم تأكيد البيانات المراجعة وحفظها.', 'Reviewed OCR data confirmed and saved.')
            : t('ocrSavedMsg', 'تم حفظ التصحيحات بنجاح.', 'Corrections saved.')
        );
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err.message || 'Failed to save review');
    } finally {
      setIsSaving(false);
    }
  };

  const updateField = (key: string, value: string) => {
    setEditData((prev) => ({ ...prev, [key]: value }));
  };

  const updateCourseRow = (idx: number, key: string, value: string) => {
    setEditData((prev) => {
      const courses = Array.isArray(prev.courses) ? [...prev.courses] : [];
      courses[idx] = { ...(courses[idx] || {}), [key]: value };
      return { ...prev, courses };
    });
  };

  const statusBadge = (status: OcrScanRecord['reviewStatus']) => {
    const map: Record<string, { bg: string; ar: string; en: string }> = {
      extracted: { bg: 'bg-sky-50 text-sky-700 border-sky-200', ar: 'مستخرج', en: 'Extracted' },
      needs_review: { bg: 'bg-amber-50 text-amber-800 border-amber-200', ar: 'يحتاج مراجعة', en: 'Needs Review' },
      student_corrected: { bg: 'bg-indigo-50 text-indigo-700 border-indigo-200', ar: 'تم تعديله', en: 'Student Corrected' },
      confirmed: { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', ar: 'مؤكد من الطالب', en: 'Confirmed' },
    };
    const item = map[status] || map.extracted;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${item.bg}`}>
        {t(`ocrStatus_${status}`, item.ar, item.en)}
      </span>
    );
  };

  const isTranscript = activeScan?.docType.includes('transcript');
  const scalarEntries = Object.entries(editData || {}).filter(
    ([k, v]) => k !== 'courses' && !Array.isArray(v) && (typeof v !== 'object' || v === null)
  );
  const coursesList: any[] = Array.isArray(editData?.courses) ? editData.courses : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 text-sadat-navy">
              <ScanLine className="w-6 h-6" />
              <h1 className="text-xl sm:text-2xl font-extrabold">
                {t('ocrTitle', 'ماسح الوثائق الأكاديمية (OCR)', 'Academic Document Scanner (OCR)')}
              </h1>
            </div>
            <p className="text-sm text-slate-600 mt-1.5">
              {t(
                'ocrSubtitle',
                'قم برفع صورة شهادة التخرج أو بيان الدرجات لاستخراج البيانات آلياً ومراجعتها قبل الحفظ.',
                'Upload a scanned graduation certificate or academic transcript (Arabic or English) to extract and review structured fields.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className={`px-2.5 py-1 rounded-full font-semibold border ${diag.tesseract_available ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
              Tesseract: {diag.tesseract_available ? 'Ready' : 'Fallback'}
            </span>
            <span className={`px-2.5 py-1 rounded-full font-semibold border ${diag.arabic_available ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
              Arabic OCR: {diag.arabic_available ? 'Ready' : 'Limited'}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3.5 text-xs sm:text-sm">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <span>
            {t(
              'ocrDisclaimer',
              'مخرجات المسح الضوئي هي بيانات مستخرجة تتطلب مراجعة بشرية، ولا تُعدل السجل الأكاديمي الرسمي إلا بعد الاعتماد الإداري.',
              'OCR output is extracted information requiring human review and never automatically overwrites official institutional academic records.'
            )}
          </span>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-4 text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-4 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Upload Form + Scan History */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleExtract} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Upload className="w-4 h-4 text-sadat-navy" />
              {t('ocrUploadHeading', 'رفع وثيقة للمسح الضوئي', 'Upload Document for OCR')}
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('ocrDocTypeLabel', 'فئة الوثيقة', 'Document Category')}
              </label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sadat-navy"
              >
                {DOC_TYPES.map((d) => (
                  <option key={d.value} value={d.value}>
                    {t(`ocrDoc_${d.value}`, d.ar, d.en)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('ocrFileLabel', 'ملف الوثيقة (PDF / JPG / PNG / WEBP — بحد أقصى 10 ميجابايت)', 'Document File (PDF / JPG / PNG / WEBP, max 10MB)')}
              </label>
              <input
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-sadat-navy file:text-white file:font-semibold"
              />
            </div>

            <button
              type="submit"
              disabled={isExtracting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sadat-navy text-white text-sm font-bold hover:opacity-95 disabled:opacity-60 transition"
            >
              {isExtracting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanLine className="w-4 h-4" />}
              {isExtracting
                ? t('ocrProcessing', 'جاري استخراج البيانات...', 'Extracting data...')
                : t('ocrRunBtn', 'تشغيل المسح الضوئي', 'Run OCR Extraction')}
            </button>
          </form>

          {/* History */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-sadat-navy" />
              {t('ocrHistoryHeading', 'سجل المسح الضوئي', 'Recent Scans')}
            </h2>
            {isLoading ? (
              <p className="text-xs text-slate-500 py-4 text-center">Loading...</p>
            ) : scans.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                {t('ocrNoScans', 'لا توجد وثائق ممسوحة بعد.', 'No documents scanned yet.')}
              </p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {scans.map((s) => (
                  <button
                    key={s._id}
                    type="button"
                    onClick={() => selectScan(s)}
                    className={`w-full text-start p-3 rounded-xl border transition ${
                      activeScan?._id === s._id
                        ? 'border-sadat-navy bg-sky-50/70'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate">{s.originalFilename}</span>
                      {statusBadge(s.reviewStatus)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {DOC_TYPES.find((d) => d.value === s.docType)?.en || s.docType} • {new Date(s.createdAt).toLocaleDateString()}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Review & Correction Workspace */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            {!activeScan ? (
              <div className="py-16 text-center text-slate-500 text-sm">
                <FileCheck2 className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                {t('ocrSelectPrompt', 'ارفع وثيقة أو اختر عملية مسح من السجل لمراجعة الحقول المستخرجة.', 'Upload a document or select a scan from the history to review extracted fields.')}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{activeScan.originalFilename}</h2>
                    <p className="text-xs text-slate-500">
                      Source: {activeScan.extractionSource} •{' '}
                      {activeScan.verifiedByInstitution
                        ? t('ocrOfficial', 'موثق رسمياً', 'Institutionally Verified')
                        : t('ocrNotOfficial', 'بيانات غير موثقة مؤسسياً بعد', 'Not Institutionally Verified')}
                    </p>
                  </div>
                  {statusBadge(activeScan.reviewStatus)}
                </div>

                {activeScan.issues && activeScan.issues.length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
                    <strong>{t('ocrIssues', 'تنبيهات تحتاج مراجعة:', 'Flagged Issues:')}</strong>
                    <ul className="list-disc list-inside mt-1 space-y-0.5">
                      {activeScan.issues.map((iss, i) => (
                        <li key={i}>{iss}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {scalarEntries.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {scalarEntries.map(([k, v]) => (
                      <div key={k}>
                        <label className="block text-xs font-bold text-slate-700 mb-1 capitalize">
                          {k.replace(/_/g, ' ')}
                        </label>
                        <input
                          type="text"
                          value={String(v ?? '')}
                          onChange={(e) => updateField(k, e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sadat-navy"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {isTranscript && coursesList.length > 0 && (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-xs text-start">
                      <thead className="bg-slate-50 text-slate-700 font-bold">
                        <tr>
                          <th className="p-2">{t('ocrCourse', 'المادة', 'Course')}</th>
                          <th className="p-2">{t('ocrCredits', 'الساعات', 'Credits')}</th>
                          <th className="p-2">{t('ocrMark', 'الدرجة', 'Mark')}</th>
                          <th className="p-2">{t('ocrGrade', 'التقدير', 'Grade')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {coursesList.map((c, idx) => (
                          <tr key={idx}>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={String(c.name || c.course_name || '')}
                                onChange={(e) => updateCourseRow(idx, 'name', e.target.value)}
                                className="w-full border border-slate-200 rounded px-2 py-1"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={String(c.credits || c.credit_hours || '')}
                                onChange={(e) => updateCourseRow(idx, 'credits', e.target.value)}
                                className="w-16 border border-slate-200 rounded px-2 py-1"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={String(c.mark || '')}
                                onChange={(e) => updateCourseRow(idx, 'mark', e.target.value)}
                                className="w-16 border border-slate-200 rounded px-2 py-1"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={String(c.grade || '')}
                                onChange={(e) => updateCourseRow(idx, 'grade', e.target.value)}
                                className="w-16 border border-slate-200 rounded px-2 py-1"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeScan.rawText && (
                  <details className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <summary className="cursor-pointer font-bold text-slate-700">
                      {t('ocrRawText', 'عرض النص الخام المستخرج', 'View Raw Extracted Text')}
                    </summary>
                    <pre className="mt-2 whitespace-pre-wrap font-mono text-[11px] max-h-40 overflow-y-auto">
                      {activeScan.rawText}
                    </pre>
                  </details>
                )}

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSaveReview('student_corrected')}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-800 text-xs sm:text-sm font-bold hover:bg-slate-50 disabled:opacity-60"
                  >
                    {t('ocrSaveCorrections', 'حفظ التصحيحات', 'Save Corrections')}
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSaveReview('confirmed')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sadat-navy text-white text-xs sm:text-sm font-bold hover:opacity-95 disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {t('ocrConfirmBtn', 'تأكيد البيانات المراجعة', 'Confirm Reviewed Data')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
