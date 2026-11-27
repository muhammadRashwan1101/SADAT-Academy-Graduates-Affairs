import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SadatLoader } from '../../components/common/SadatLoader';
import {
  FileText,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Eye,
  Filter,
  User,
  Calendar,
  FileType2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { DocumentReviewModal } from './DocumentReviewModal';

const DOC_TYPE_LABELS: Record<string, string> = {
  national_id: 'بطاقة الرقم القومي',
  clearance_receipt: 'إيصال إخلاء الطرف',
  military_service: 'وثيقة التجنيد / الإعفاء العسكري',
  personal_photo: 'صورة شخصية',
  birth_certificate: 'شهادة الميلاد',
  high_school_cert: 'شهادة الثانوية العامة',
  power_of_attorney: 'توكيل رسمي',
  correction_evidence: 'مستند تصحيح بيانات',
  other: 'مستند آخر',
};

const STATUS_FILTER_OPTIONS = [
  { value: 'pending', label: 'بانتظار المراجعة', color: 'text-amber-700 bg-amber-50' },
  { value: 'approved', label: 'تمت الموافقة', color: 'text-emerald-700 bg-emerald-50' },
  { value: 'rejected', label: 'مرفوض', color: 'text-rose-700 bg-rose-50' },
  { value: 'all', label: 'الكل', color: 'text-slate-700 bg-slate-50' },
];

export const AdminDocumentReviewPage: React.FC = () => {
  const [documents, setDocuments] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchDocuments = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/documents/admin/pending', {
        params: { status: statusFilter, page, limit: 15 },
      });
      if (res.data.success) {
        setDocuments(res.data.data.documents);
        setTotal(res.data.data.total);
        if (typeof res.data.data.pendingCount === 'number') {
          setPendingCount(res.data.data.pendingCount);
        }
        setPage(res.data.data.page);
        setTotalPages(res.data.data.totalPages);
      }
    } catch (err) {
      console.error('Failed to load pending documents:', err);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const openReview = (doc: any) => {
    setSelectedDoc(doc);
    setIsModalOpen(true);
  };

  const handleReviewComplete = () => {
    setIsModalOpen(false);
    setSelectedDoc(null);
    fetchDocuments();
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            مركز مراجعة المستندات الواردة
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            مراجعة واعتماد المستندات المرفوعة من الخريجين مع إمكانية التحديث التلقائي لإخلاء الطرف
          </p>
        </div>
        <button
          onClick={fetchDocuments}
          className="flex items-center gap-2 px-4 py-2 bg-sadat-navy text-white text-xs font-bold rounded-xl hover:bg-sadat-blue transition-colors shadow-sm"
        >
          <RefreshCw className="w-4 h-4" />
          تحديث
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => { setStatusFilter(opt.value); setPage(1); }}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
              statusFilter === opt.value
                ? 'border-sadat-navy bg-sadat-navy text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {opt.label}
            {opt.value === 'pending' && pendingCount > 0 && statusFilter !== 'pending' && (
              <span className="mr-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-amber-500 text-white text-[10px] rounded-full">
                {pendingCount}
              </span>
            )}
          </button>
        ))}
        <div className="mr-auto flex items-center text-xs text-slate-400 gap-1">
          <Filter className="w-3.5 h-3.5" />
          <span>إجمالي: {total} مستند</span>
        </div>
      </div>

      {/* Document Table */}
      {isLoading ? (
        <SadatLoader className="py-16" size="sm" message="جاري تحميل المستندات..." />
      ) : documents.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-2xl border border-slate-200">
          <FileText className="w-12 h-12 text-slate-200 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-500">
            {statusFilter === 'pending'
              ? 'لا توجد مستندات بانتظار المراجعة حالياً'
              : 'لا توجد مستندات في هذه الفئة'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-slate-600 font-bold">
                  <th className="py-3 px-4">الخريج</th>
                  <th className="py-3 px-4">المستند</th>
                  <th className="py-3 px-4">النوع</th>
                  <th className="py-3 px-4">تاريخ الرفع</th>
                  <th className="py-3 px-4">الحالة</th>
                  <th className="py-3 px-4 text-center">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documents.map((doc) => (
                  <tr key={doc._id} className="hover:bg-slate-50/60 transition-colors">
                    {/* Graduate */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-sadat-navy/10 flex items-center justify-center shrink-0">
                          <User className="w-3.5 h-3.5 text-sadat-navy" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">
                            {doc.graduate?.fullNameAr || '—'}
                          </p>
                          <p className="text-[10px] font-mono text-sadat-blue">
                            {doc.graduate?.studentId || '—'}
                          </p>
                        </div>
                      </div>
                    </td>
                    {/* Document title */}
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800 max-w-[180px] truncate">{doc.title}</p>
                      <p className="text-[10px] text-slate-400">{doc.originalFileName}</p>
                      {doc.uploadReason && (
                        <p className="mt-1 inline-block text-[10px] font-bold text-sadat-blue bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md max-w-[200px] truncate" title={doc.uploadReason}>
                          السبب: {doc.uploadReason}
                        </p>
                      )}
                    </td>
                    {/* Type */}
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 text-slate-600 rounded-lg font-medium">
                        <FileType2 className="w-3 h-3" />
                        {DOC_TYPE_LABELS[doc.documentType] || doc.documentType}
                      </span>
                    </td>
                    {/* Date */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 text-slate-500">
                        <Calendar className="w-3 h-3" />
                        {new Date(doc.createdAt).toLocaleDateString('ar-EG', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {new Date(doc.createdAt).toLocaleTimeString('ar-EG', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </td>
                    {/* Status */}
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold ${
                          doc.reviewStatus === 'approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : doc.reviewStatus === 'rejected'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {doc.reviewStatus === 'approved' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : doc.reviewStatus === 'rejected' ? (
                          <XCircle className="w-3 h-3" />
                        ) : (
                          <AlertTriangle className="w-3 h-3" />
                        )}
                        {doc.reviewStatus === 'approved'
                          ? 'تمت الموافقة'
                          : doc.reviewStatus === 'rejected'
                          ? 'مرفوض'
                          : 'بانتظار المراجعة'}
                      </span>
                    </td>
                    {/* Actions */}
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openReview(doc)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sadat-navy text-white text-[11px] font-bold rounded-lg hover:bg-sadat-blue transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {doc.reviewStatus === 'pending' ? 'مراجعة' : 'عرض'}
                        </button>
                        {doc.graduate?._id && (
                          <Link
                            to={`/admin/graduates?search=${doc.graduate.studentId}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 text-slate-600 text-[11px] font-medium rounded-lg hover:bg-slate-50 transition-colors"
                            title="فتح ملف الخريج"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/50">
              <span className="text-xs text-slate-500">
                صفحة {page} من {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-white transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-white transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Review Modal */}
      {isModalOpen && selectedDoc && (
        <DocumentReviewModal
          document={selectedDoc}
          onClose={() => { setIsModalOpen(false); setSelectedDoc(null); }}
          onComplete={handleReviewComplete}
        />
      )}
    </div>
  );
};

