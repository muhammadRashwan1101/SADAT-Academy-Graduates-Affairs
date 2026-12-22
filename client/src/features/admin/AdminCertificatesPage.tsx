import React, { useState, useEffect } from 'react';
import {toFileUrl} from '../../utils/fileURL';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import {
  Award,
  Search,
  Download,
  ExternalLink,
  ShieldAlert,
  AlertTriangle,
  QrCode,
  Lock,
} from 'lucide-react';

export const AdminCertificatesPage: React.FC = () => {
  const [certificates, setCertificates] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Revocation Modal
  const [selectedCert, setSelectedCert] = useState<any>(null);
  const [revocationReason, setRevocationReason] = useState('');
  const [isRevoking, setIsRevoking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchCertificates = async () => {
    try {
      setIsLoading(true);
      const params: any = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;

      const res = await api.get('/certificates/admin/all', { params });
      if (res.data.success) {
        setCertificates(res.data.data.certificates);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCertificates();
  }, [statusFilter]);

  const handleRevokeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCert) return;
    setErrorMsg(null);
    setIsRevoking(true);

    try {
      const res = await api.patch(`/certificates/admin/${selectedCert._id}/revoke`, {
        reason: revocationReason,
      });

      if (res.data.success) {
        setSelectedCert(null);
        setRevocationReason('');
        fetchCertificates();
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'فشل إلغاء الشهادة.');
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            سجل الشهادات الرسمية الصادرة والتحقق
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            إدارة وتتبع الشهادات المعتمدة، الباركود الذكي، وإجراءات الإلغاء والاستبدال
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="font-bold text-slate-600 shrink-0">تصفية حسب الحالة:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
          >
            <option value="">جميع الحالات</option>
            <option value="valid">معتمدة وسارية (Valid)</option>
            <option value="revoked">ملغاة رسمياً (Revoked)</option>
            <option value="superseded">مستبدلة بنسخة أحدث (Superseded)</option>
          </select>
        </div>

        <div className="w-full sm:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') fetchCertificates();
            }}
            placeholder="بحث برقم السيريال، كود الطالب، أو اسم الخريج..."
            className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
          />
        </div>
      </div>

      {/* Certificates Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center text-slate-400 text-xs">جاري تحميل سجل الشهادات الصادرة...</div>
        ) : certificates.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Award className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-semibold">لا توجد شهادات مطابقة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-bold">
                  <th className="py-3.5 px-4">الرقم التسلسلي للشهادة</th>
                  <th className="py-3.5 px-4">اسم الخريج / الكود</th>
                  <th className="py-3.5 px-4">نوع الشهادة</th>
                  <th className="py-3.5 px-4">تاريخ الإصدار</th>
                  <th className="py-3.5 px-4">الحالة</th>
                  <th className="py-3.5 px-4">المسؤول المصدر</th>
                  <th className="py-3.5 px-4 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {certificates.map((cert) => (
                  <tr key={cert._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-sadat-navy">
                      {cert.serialNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800">{cert.snapshot?.studentNameAr}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{cert.studentId}</div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {cert.certificateTitleAr}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(cert.issueDate).toLocaleDateString('ar-EG')}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={cert.verificationStatus} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {cert.issuedByName || 'الإدارة المركزية'}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <a
                          href={toFileUrl(cert.pdfUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
                          title="تحميل PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                        <Link
                          to={`/verify/${cert.serialNumber}`}
                          target="_blank"
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-sadat-blue rounded-lg transition-colors"
                          title="صفحة التحقق الإلكترونية"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        {cert.verificationStatus === 'valid' && (
                          <button
                            onClick={() => {
                              setSelectedCert(cert);
                              setRevocationReason('');
                              setErrorMsg(null);
                            }}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors font-bold text-[11px]"
                            title="إلغاء الشهادة"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Revocation Modal */}
      {selectedCert && (
        <Modal
          isOpen={!!selectedCert}
          onClose={() => setSelectedCert(null)}
          title={`إلغاء الشهادة الرسمية: ${selectedCert.serialNumber}`}
          description={`الصادرة للخريج: ${selectedCert.snapshot?.studentNameAr}`}
          maxWidth="md"
        >
          <form onSubmit={handleRevokeSubmit} className="space-y-4 text-xs">
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl">
              <strong>تحذير إداري وقانوني:</strong> سيتم تعطيل الاستعلام عن هذه الشهادة فوراً ووسمها بـ (ملغاة) في بوابة التحقق الإلكترونية وسجل الشركات، مع حفظ سبب الإلغاء والمسؤول في سجل التدقيق غير القابل للتعديل.
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                سبب الإلغاء الإداري الإلزامي:
              </label>
              <textarea
                required
                rows={3}
                value={revocationReason}
                onChange={(e) => setRevocationReason(e.target.value)}
                placeholder="أدخل سبب الإلغاء الرسمي (قرار مجلس كلية، خطأ مادي، حكم قضائي...)"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-rose-600 outline-none text-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedCert(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50"
              >
                تراجع
              </button>
              <button
                type="submit"
                disabled={isRevoking}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition-all shadow-sm disabled:opacity-50"
              >
                {isRevoking ? 'جاري الإلغاء...' : 'تأكيد إلغاء الشهادة'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

