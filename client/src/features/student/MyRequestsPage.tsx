import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  Clock,
  FileText,
  Download,
  AlertCircle,
  ExternalLink,
  PlusCircle,
  CheckCircle2,
} from 'lucide-react';

export const MyRequestsPage: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchRequests = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/certificates/my-requests');
      if (res.data.success) {
        setRequests(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const getCertificateName = (type: string) => {
    switch (type) {
      case 'graduation_certificate_ar':
        return 'شهادة تخرج باللغة العربية';
      case 'graduation_certificate_en':
        return 'شهادة تخرج باللغة الإنجليزية';
      case 'detailed_transcript':
        return 'بيان درجات تفصيلي';
      case 'temporary_certificate':
        return 'إفادة / شهادة مؤقتة';
      case 'wall_diploma':
        return 'شهادة جدارية معتمدة';
      default:
        return type;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            طلبات الشهادات والمتابعة
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            سجل وتاريخ جميع طلبات استخراج الشهادات وبيان الدرجات المقدمة من قبلك
          </p>
        </div>

        <Link
          to="/student/request-certificate"
          className="inline-flex items-center gap-2 px-4 py-2 bg-sadat-navy text-white text-xs font-bold rounded-xl hover:bg-sadat-navyDark transition-colors shadow-sm"
        >
          <PlusCircle className="w-4 h-4" />
          <span>طلب شهادة جديدة</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="py-20 text-center">
          <div className="animate-spin w-10 h-10 border-4 border-sadat-navy border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-sm text-slate-500 font-medium">جاري تحميل سجل الطلبات...</p>
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
          <Clock className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <h3 className="text-base font-bold text-slate-700">لا توجد طلبات شهادات مقدمة حالياً</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            بعد استكمال إخلاء الطرف، يمكنك تقديم طلب استخراج أي شهادة رسمية من خلال البوابة.
          </p>
          <Link
            to="/student/request-certificate"
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-sadat-navy text-white text-xs font-bold rounded-xl hover:bg-sadat-navyDark transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>تقديم طلب جديد الآن</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const isIssued = req.requestStatus === 'issued' && req.issuedCertificateId;
            return (
              <div
                key={req._id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-base text-sadat-navy">
                        {getCertificateName(req.certificateType)}
                      </span>
                      <StatusBadge status={req.requestStatus} size="sm" />
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      رقم الطلب المرجعي: <span className="font-mono font-bold text-slate-700">{req.requestReference}</span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-500 text-left sm:text-right">
                    <span>تاريخ التقديم: </span>
                    <span className="font-semibold text-slate-700">
                      {new Date(req.createdAt).toLocaleDateString('ar-EG', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div>
                    <span className="text-slate-400 block mb-0.5">عدد النسخ:</span>
                    <span className="font-bold text-slate-800">{req.numberOfCopies} نسخة</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">طريقة الاستلام:</span>
                    <span className="font-bold text-slate-800">
                      {req.deliveryMethod === 'digital' ? 'نسخة رقمية معتمدة PDF' : 'استلام ورقي'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">الغرض المدون:</span>
                    <span className="font-bold text-slate-800">{req.purpose || 'غير محدد'}</span>
                  </div>
                </div>

                {/* Review comments / Issuance callout */}
                {req.reviewComments && (
                  <div className="text-xs bg-blue-50/60 p-3.5 rounded-xl border border-blue-100 text-slate-700">
                    <span className="font-bold text-sadat-navy block mb-1">
                      ملاحظة إدارة شؤون الخريجين ({req.reviewedByName || 'المراجع'}):
                    </span>
                    <p className="text-slate-600 font-medium">{req.reviewComments}</p>
                  </div>
                )}

                {/* If issued: show direct download and verification */}
                {isIssued && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-green-50 border border-green-200 rounded-xl gap-3 text-xs text-green-900">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
                      <div>
                        <span className="font-bold block">تم إصدار الشهادة الرسمية بنجاح</span>
                        <span>
                          السيريال الرسمي: <span className="font-mono font-bold">{req.issuedCertificateId?.serialNumber}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={req.issuedCertificateId?.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-green-700 hover:bg-green-800 text-white font-bold rounded-lg transition-colors shadow-sm"
                      >
                        <Download className="w-4 h-4" />
                        <span>تحميل الشهادة (PDF)</span>
                      </a>
                      <Link
                        to={`/verify/${req.issuedCertificateId?.serialNumber}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-green-900 border border-green-300 font-bold rounded-lg hover:bg-green-100 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>التحقق من صحتها</span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

