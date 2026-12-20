import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SadatLoader } from '../../components/common/SadatLoader';
import { useLanguage } from '../../context/LanguageContext';
import {
  Award,
  Download,
  ExternalLink,
  QrCode,
  ShieldCheck,
  Calendar,
  FileText,
} from 'lucide-react';

export const IssuedCertificatesPage: React.FC = () => {
  const { t, language } = useLanguage();
  const [certificates, setCertificates] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCertificates = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/certificates/my-issued');
      if (res.data.success) {
        setCertificates(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCertificates();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            {t('icert_title', 'الشهادات الرسمية المعتمدة الصادرة', 'Official Issued Certificates')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t('icert_sub', 'مستودع الشهادات الرقمية الصادرة رسمياً والمزودة برمز التحقق QR والأختام المؤسسية', 'Repository of officially issued digital certificates with QR verification and institutional seals')}
          </p>
        </div>

        <Link
          to="/student/request-certificate"
          className="inline-flex items-center gap-2 px-4 py-2 bg-sadat-navy text-white text-xs font-bold rounded-xl hover:bg-sadat-navyDark transition-colors shadow-sm"
        >
          <FileText className="w-4 h-4" />
          <span>{t('icert_req_btn', 'طلب شهادة جديدة', 'Request New Certificate')}</span>
        </Link>
      </div>

      {isLoading ? (
        <SadatLoader message={t('icert_loading', 'جاري فحص الشهادات الصادرة...', 'Loading issued certificates...')} />
      ) : certificates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
          <Award className="w-16 h-16 mx-auto mb-3 opacity-30 text-sadat-blue" />
          <h3 className="text-base font-bold text-slate-700">{t('icert_empty', 'لا توجد شهادات رسمية صادرة بعد', 'No issued certificates yet')}</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            {t('icert_empty_sub', 'بمجرد اعتماد طلب الشهادة من قبل إدارة شؤون الخريجين، سيتم توليد الشهادة وإصدارها هنا مع ملف PDF ورمز QR فوري.', 'Once your certificate request is approved, your PDF certificate and QR code will appear here.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {certificates.map((cert) => (
            <div
              key={cert._id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
            >
              {/* Card Header Top */}
              <div className="p-6 pb-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-slate-50">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-sadat-blue bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                      {t('common.academyName')}
                    </span>
                    <h3 className="text-lg font-bold text-sadat-navy">
                      {language === 'en' ? (cert.certificateTitleEn || cert.certificateTitleAr) : cert.certificateTitleAr}
                    </h3>
                    <p className="text-xs text-slate-400 font-sans">{cert.certificateTitleEn}</p>
                  </div>
                  <StatusBadge status={cert.verificationStatus} size="sm" />
                </div>
              </div>

              {/* Card Body */}
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                  <div>
                    <span className="text-slate-400 block mb-0.5">الرقم التسلسلي:</span>
                    <span className="font-mono font-bold text-sadat-navy text-sm">
                      {cert.serialNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">تاريخ الإصدار:</span>
                    <span className="font-bold text-slate-700">
                      {new Date(cert.issueDate).toLocaleDateString('ar-EG', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">الكلية والتخصص:</span>
                    <span className="font-bold text-slate-800">
                      {cert.snapshot?.facultyAr} — {cert.snapshot?.departmentAr}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">التقدير العام:</span>
                    <span className="font-bold text-emerald-800">
                      {cert.snapshot?.gradeEquivalent}
                    </span>
                  </div>
                </div>

                {/* QR Code and Cryptographic Seal Details */}
                <div className="flex items-center gap-4 p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                  {cert.qrCodeDataUrl ? (
                    <img
                      src={cert.qrCodeDataUrl}
                      alt="QR Code"
                      className="w-16 h-16 rounded-lg border border-slate-200 bg-white p-1 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0">
                      <QrCode className="w-8 h-8 text-slate-400" />
                    </div>
                  )}
                  <div className="text-[11px] space-y-1">
                    <span className="font-bold text-slate-800 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>رمز تحقق مشفر وغير قابل للتزوير</span>
                    </span>
                    <p className="text-slate-500 font-mono text-[10px] truncate max-w-xs">
                      Hash: {cert.signingMetadata?.tamperProofHash?.slice(0, 32)}...
                    </p>
                    <p className="text-slate-400 text-[10px]">
                      معتمد بواسطة: {cert.issuedByName || 'إدارة شؤون الخريجين'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
                <Link
                  to={`/verify/${cert.serialNumber}`}
                  target="_blank"
                  className="text-xs font-bold text-sadat-blue hover:underline flex items-center gap-1"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>صفحة التحقق الإلكترونية</span>
                </Link>

                <a
                  href={cert.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold text-xs rounded-xl shadow-sm transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل PDF رسمي</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

