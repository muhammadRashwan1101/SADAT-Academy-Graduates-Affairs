import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useLanguage } from '../../context/LanguageContext';
import {
  Users2,
  Send,
  AlertCircle,
  CheckCircle2,
  FileText,
  Clock,
  ShieldAlert,
} from 'lucide-react';

export const DelegationPage: React.FC = () => {
  const { t } = useLanguage();
  const [delegations, setDelegations] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form State
  const [repName, setRepName] = useState('');
  const [repNationalId, setRepNationalId] = useState('');
  const [repPhone, setRepPhone] = useState('');
  const [relationship, setRelationship] = useState('والد الخريج (درجة قرابة أولى)');
  const [reason, setReason] = useState('');
  const [poaDocId, setPoaDocId] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchDelegations = async () => {
    try {
      setIsLoading(true);
      const [delRes, docRes] = await Promise.all([
        api.get('/delegation/my'),
        api.get('/documents/my'),
      ]);
      if (delRes.data.success) {
        setDelegations(delRes.data.data);
      }
      if (docRes.data.success) {
        setDocuments(docRes.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDelegations();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await api.post('/delegation', {
        representativeName: repName,
        representativeNationalId: repNationalId,
        representativePhone: repPhone,
        relationship,
        reason,
        powerOfAttorneyDocumentId: poaDocId || undefined,
      });

      if (res.data.success) {
        setSuccessMsg(t('del_ok', 'تم تقديم طلب التوكيل بنجاح وهو الآن قيد المراجعة الإدارية.', 'Delegation request submitted and is now under administrative review.'));
        setRepName('');
        setRepNationalId('');
        setRepPhone('');
        setReason('');
        setPoaDocId('');
        fetchDelegations();
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || t('del_err', 'فشل تقديم طلب التوكيل.', 'Failed to submit delegation request.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            توكيل استلام الشهادات الرسمية
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            تقديم ومتابعة طلبات توكيل ممثل رسمي لاستلام الشهادات الورقية نيابة عن الخريج
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit space-y-4">
          <h3 className="text-base font-bold text-sadat-navy flex items-center gap-2 pb-3 border-b border-slate-100">
            <Users2 className="w-5 h-5 text-sadat-blue" />
            <span>طلب توكيل جديد</span>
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

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">اسم الوكيل / المندوب ثلاثياً</label>
              <input
                type="text"
                required
                value={repName}
                onChange={(e) => setRepName(e.target.value)}
                placeholder="الاسم كما هو بالبطاقة الشخصية"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">الرقم القومي للوكيل (14 رقم)</label>
              <input
                type="text"
                required
                maxLength={14}
                value={repNationalId}
                onChange={(e) => setRepNationalId(e.target.value)}
                placeholder="29901010100000"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 font-sans tracking-wider"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">رقم هاتف الوكيل</label>
              <input
                type="text"
                required
                value={repPhone}
                onChange={(e) => setRepPhone(e.target.value)}
                placeholder="01012345678"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 font-sans"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">صلة القرابة أو الصفة القانونية</label>
              <select
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
              >
                <option value="والد الخريج (درجة قرابة أولى)">والد الخريج (درجة قرابة أولى)</option>
                <option value="والدة الخريجة (درجة قرابة أولى)">والدة الخريجة (درجة قرابة أولى)</option>
                <option value="شقيق الخريج / شقيقة الخريجة">شقيق الخريج / شقيقة الخريجة</option>
                <option value="الزوج / الزوجة">الزوج / الزوجة</option>
                <option value="محامٍ موكل بتوكيل رسمي خاص">محامٍ موكل بتوكيل رسمي خاص</option>
                <option value="مندوب جهة العمل الرسمية">مندوب جهة العمل الرسمية</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">سبب التوكيل</label>
              <textarea
                required
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="مثال: تواجد الخريج خارج البلاد، ظروف صحية..."
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">مستند التوكيل المرفق (اختياري)</label>
              <select
                value={poaDocId}
                onChange={(e) => setPoaDocId(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
              >
                <option value="">بدون إرفاق توكيل (أو سيتم إبرازه عند الاستلام)</option>
                {documents.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.title} ({d.originalFileName})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>جاري إرسال الطلب...</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>تقديم طلب التوكيل</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Delegations List */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <div>
              <h3 className="text-base font-bold text-sadat-navy">سجل طلبات التوكيل</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                متابعة قرارات الاعتماد لمندوبي استلام الشهادات
              </p>
            </div>
            <span className="text-xs bg-slate-100 text-slate-700 font-bold px-2.5 py-1 rounded-full">
              {delegations.length} طلب
            </span>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-slate-400 text-xs">جاري التحميل...</div>
          ) : delegations.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <Users2 className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm font-semibold">لا توجد طلبات توكيل سابقة</p>
              <p className="text-xs mt-1 text-slate-400">
                في حال تعذر حضورك شخصياً لاستلام الشهادة الورقية، يمكنك توكيل أحد أقاربك من الدرجة الأولى
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {delegations.map((del) => (
                <div
                  key={del._id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/30 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-sadat-navy">{del.representativeName}</span>
                      <StatusBadge status={del.status} size="sm" />
                    </div>
                    <span className="text-xs text-slate-400">
                      {new Date(del.createdAt).toLocaleDateString('ar-EG')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white p-3 rounded-lg border border-slate-100">
                    <div>
                      <span className="text-slate-400 block mb-0.5">الرقم القومي:</span>
                      <span className="font-mono font-bold text-slate-700">{del.representativeNationalId}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">صلة القرابة:</span>
                      <span className="font-bold text-slate-700">{del.relationship}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">رقم الهاتف:</span>
                      <span className="font-bold text-slate-700 font-sans">{del.representativePhone}</span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600">
                    <span className="font-bold text-slate-700">السبب المدون: </span>
                    <span>{del.reason}</span>
                  </div>

                  {del.reviewComments && (
                    <div className="p-2.5 bg-slate-100 rounded-lg text-xs text-slate-700">
                      <span className="font-bold block mb-0.5">
                        قرار المراجعة ({del.reviewedByName || 'الإدارة'}):
                      </span>
                      <span>{del.reviewComments}</span>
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

