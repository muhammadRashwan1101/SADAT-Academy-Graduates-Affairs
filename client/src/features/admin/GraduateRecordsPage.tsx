import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import {
  Search,
  Users,
  GraduationCap,
  FileCheck2,
  Award,
  ExternalLink,
  Download,
  Eye,
  Building,
  CheckCircle2,
} from 'lucide-react';

export const GraduateRecordsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [graduates, setGraduates] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || searchParams.get('q') || '');
  const [yearFilter, setYearFilter] = useState('');
  const [facultyFilter, setFacultyFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Dossier modal
  const [selectedGraduate, setSelectedGraduate] = useState<any>(null);
  const [dossierDetails, setDossierDetails] = useState<any>(null);
  const [isLoadingDossier, setIsLoadingDossier] = useState(false);

  const fetchGraduates = async (queryTerm = searchTerm) => {
    try {
      setIsLoading(true);
      const params: any = { page, limit: 15 };
      if (queryTerm) params.q = queryTerm;
      if (yearFilter) params.year = yearFilter;
      if (facultyFilter) params.faculty = facultyFilter;

      const res = await api.get('/graduates/search', { params });
      if (res.data.success) {
        setGraduates(res.data.data.graduates);
        setTotal(res.data.data.total);
        setTotalPages(res.data.data.totalPages);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGraduates();
  }, [page, yearFilter, facultyFilter]);

  // Handle URL parameters for automatic dossier opening (e.g. from Dashboard or Title Bar search)
  useEffect(() => {
    const handleUrlOpen = async () => {
      const openStdId = searchParams.get('openStudentId');
      const openGradId = searchParams.get('openId');
      const qParam = searchParams.get('search') || searchParams.get('q');

      if (qParam && qParam !== searchTerm) {
        setSearchTerm(qParam);
        fetchGraduates(qParam);
      }

      if (openGradId) {
        handleOpenDossier({ _id: openGradId });
      } else if (openStdId) {
        setSearchTerm(openStdId);
        try {
          setIsLoading(true);
          const res = await api.get('/graduates/search', { params: { q: openStdId, limit: 5 } });
          if (res.data.success && res.data.data.graduates.length > 0) {
            const found =
              res.data.data.graduates.find(
                (g: any) => g.studentId?.toUpperCase() === openStdId.toUpperCase()
              ) || res.data.data.graduates[0];
            setGraduates(res.data.data.graduates);
            setTotal(res.data.data.total);
            setTotalPages(res.data.data.totalPages);
            handleOpenDossier(found);
          }
        } catch (err) {
          console.error('Failed to auto-open graduate dossier from URL:', err);
        } finally {
          setIsLoading(false);
        }
      }
    };

    handleUrlOpen();
  }, [searchParams]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchGraduates();
  };

  const handleOpenDossier = async (grad: any) => {
    setSelectedGraduate(grad);
    try {
      setIsLoadingDossier(true);
      const res = await api.get(`/graduates/${grad._id}`);
      if (res.data.success) {
        setDossierDetails(res.data.data);
        if (res.data.data?.graduate) {
          setSelectedGraduate(res.data.data.graduate);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingDossier(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            سجلات وقوائم الخريجين الأكاديمية
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            البحث والتدقيق في الملفات الأكاديمية الرسمية واستعراض مسوغات وإخلاء طرف الخريجين
          </p>
        </div>
        <span className="text-xs bg-slate-100 text-slate-700 font-bold px-3 py-1.5 rounded-xl border border-slate-200">
          إجمالي السجلات: {total} خريج
        </span>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div className="sm:col-span-2 relative">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="البحث بالاسم، الرقم الأكاديمي، أو الرقم القومي..."
              className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
          </div>

          <div>
            <select
              value={yearFilter}
              onChange={(e) => {
                setYearFilter(e.target.value);
                setPage(1);
              }}
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
            >
              <option value="">جميع سنوات التخرج</option>
              <option value="2024">دفعة 2024</option>
              <option value="2023">دفعة 2023</option>
              <option value="2022">دفعة 2022</option>
            </select>
          </div>

          <div>
            <button
              type="submit"
              className="w-full py-2.5 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5"
            >
              <Search className="w-4 h-4" />
              <span>بحث وتصفية</span>
            </button>
          </div>
        </form>
      </div>

      {/* Graduates Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center text-slate-400 text-xs">جاري تحميل سجلات الخريجين...</div>
        ) : graduates.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Users className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-semibold">لم يتم العثور على نتائج مطابقة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-bold">
                  <th className="py-3.5 px-4">الرقم الأكاديمي</th>
                  <th className="py-3.5 px-4">اسم الخريج (عربي / إنجليزي)</th>
                  <th className="py-3.5 px-4">الرقم القومي</th>
                  <th className="py-3.5 px-4">الكلية والتخصص</th>
                  <th className="py-3.5 px-4">دفعة التخرج</th>
                  <th className="py-3.5 px-4">التقدير / GPA</th>
                  <th className="py-3.5 px-4 text-center">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {graduates.map((grad) => (
                  <tr key={grad._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-sadat-navy">
                      {grad.studentId}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800">{grad.personalInformation?.fullNameAr}</div>
                      <div className="text-[10px] text-slate-400 font-sans">{grad.personalInformation?.fullNameEn}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {grad.nationalId}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-700">{grad.academicInformation?.department}</div>
                      <div className="text-[10px] text-slate-400">{grad.academicInformation?.faculty}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      دور {grad.academicInformation?.graduationRound} {grad.academicInformation?.graduationYear}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {grad.academicInformation?.gradeEquivalent?.split('(')[0]}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleOpenDossier(grad)}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 hover:bg-sadat-navy hover:text-white text-slate-700 rounded-lg transition-colors font-bold text-[11px]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>الملف الأكاديمي</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>صفحة {page} من {totalPages}</span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="px-3 py-1 bg-slate-100 rounded hover:bg-slate-200 disabled:opacity-40"
              >
                السابق
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="px-3 py-1 bg-slate-100 rounded hover:bg-slate-200 disabled:opacity-40"
              >
                التالي
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Full Dossier Modal */}
      {selectedGraduate && (
        <Modal
          isOpen={!!selectedGraduate}
          onClose={() => {
            setSelectedGraduate(null);
            setDossierDetails(null);
          }}
          title={`ملف الخريج: ${selectedGraduate.personalInformation?.fullNameAr} (${selectedGraduate.studentId})`}
          description="السجل الأكاديمي الكامل ومصفوفة إخلاء الطرف والمستندات والشهادات الصادرة"
          maxWidth="3xl"
        >
          {isLoadingDossier || !dossierDetails ? (
            <div className="py-12 text-center text-xs text-slate-400">جاري تحميل السجل الكامل...</div>
          ) : (
            <div className="space-y-6 text-xs">
              {/* Academic Overview Box */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <span className="text-slate-400 block mb-0.5">الكلية:</span>
                  <span className="font-bold text-slate-800">{dossierDetails.graduate.academicInformation?.faculty}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">القسم:</span>
                  <span className="font-bold text-slate-800">{dossierDetails.graduate.academicInformation?.department}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">سنة التخرج:</span>
                  <span className="font-bold text-slate-800">
                    دور {dossierDetails.graduate.academicInformation?.graduationRound} {dossierDetails.graduate.academicInformation?.graduationYear}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">التقدير العام:</span>
                  <span className="font-bold text-emerald-800">{dossierDetails.graduate.academicInformation?.gradeEquivalent}</span>
                </div>
              </div>

              {/* Clearance Status by 4 Departments */}
              <div>
                <h4 className="font-bold text-sm text-sadat-navy mb-2 flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-sadat-blue" />
                  <span>حالة إخلاء الطرف (الأقسام الأربعة):</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {dossierDetails.clearance?.stages?.map((stage: any) => (
                    <div key={stage.department} className="p-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-800 block">{stage.departmentNameAr}</span>
                        <span className="text-[10px] text-slate-400">{stage.reviewedByName || 'قيد الانتظار'}</span>
                      </div>
                      <StatusBadge status={stage.status} size="sm" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Issued Certificates */}
              <div>
                <h4 className="font-bold text-sm text-sadat-navy mb-2 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-sadat-blue" />
                  <span>الشهادات الصادرة رسمياً:</span>
                </h4>
                {dossierDetails.issuedCertificates?.length === 0 ? (
                  <p className="text-slate-400">لا توجد شهادات رسمية صادرة بعد لهذا الخريج.</p>
                ) : (
                  <div className="space-y-2">
                    {dossierDetails.issuedCertificates?.map((cert: any) => (
                      <div key={cert._id} className="p-3 bg-white rounded-lg border border-slate-200 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-slate-800">{cert.certificateTitleAr}</span>
                          <span className="text-[11px] text-slate-500 font-mono block">السيريال: {cert.serialNumber}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={cert.verificationStatus} size="sm" />
                          <a
                            href={cert.pdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded"
                            title="تحميل PDF"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Uploaded Documents */}
              <div>
                <h4 className="font-bold text-sm text-sadat-navy mb-2">المستندات المرفوعة بالملف:</h4>
                <div className="space-y-2">
                  {dossierDetails.documents?.map((doc: any) => (
                    <div key={doc._id} className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
                      <span>{doc.title} ({doc.originalFileName})</span>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={doc.reviewStatus} size="sm" />
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sadat-blue hover:underline"
                        >
                          معاينة
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
};

