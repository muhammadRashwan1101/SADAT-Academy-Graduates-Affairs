import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import {
  Building2,
  Search,
  CheckCircle2,
  Clock,
  Eye,
  CreditCard,
  ExternalLink,
  FileCheck,
  ShieldCheck,
  AlertCircle,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  PlusCircle,
} from 'lucide-react';

export const AdminVerificationsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'requests' | 'contracts'>('requests');
  const [requests, setRequests] = useState<any[]>([]);
  const [contracts, setContracts] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedReq, setSelectedReq] = useState<any>(null);

  // Contract Action Modal state
  const [selectedCompany, setSelectedCompany] = useState<any>(null);
  const [contractAction, setContractAction] = useState<'approve' | 'renew' | 'suspend' | 'activate' | null>(null);
  const [totalAllowance, setTotalAllowance] = useState(100);
  const [durationMonths, setDurationMonths] = useState(12);
  const [discountedFee, setDiscountedFee] = useState(250);
  const [notes, setNotes] = useState('');
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const fetchVerifications = async () => {
    try {
      setIsLoading(true);
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      if (search) params.search = search;

      const res = await api.get('/verification/admin/list', { params });
      if (res.data.success) {
        setRequests(res.data.data.requests);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchContracts = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/verification/admin/contracts');
      if (res.data.success) {
        setContracts(res.data.data.contracts);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'requests') {
      fetchVerifications();
    } else {
      fetchContracts();
    }
  }, [activeTab, statusFilter]);

  const handleContractActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompany || !contractAction) return;

    try {
      setIsSubmittingAction(true);
      setActionError('');
      setActionSuccess('');

      const res = await api.patch(`/verification/admin/contracts/${selectedCompany.companyId}`, {
        action: contractAction === 'activate' ? 'approve' : contractAction,
        totalAllowance: Number(totalAllowance),
        durationMonths: Number(durationMonths),
        discountedFeePerCheck: Number(discountedFee),
        notes,
      });

      if (res.data.success) {
        setActionSuccess('تم تحديث حالة الاتفاقية المؤسسية بنجاح.');
        setTimeout(() => {
          setSelectedCompany(null);
          setContractAction(null);
          setActionSuccess('');
          fetchContracts();
        }, 1200);
      }
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'تعذر إتمام الإجراء على العقد');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight font-cairo">
            استعلامات وتدقيق شهادات الخريجين للشركات
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            متابعة طلبات المصادقة الواردة من قطاع الأعمال، إدارة اتفاقيات التحقق المؤسسي، ومراقبة الحصص السنوية
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveTab('requests')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'requests'
                ? 'bg-white text-sadat-navy shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            سجلات استعلامات الشهادات ({requests.length})
          </button>
          <button
            onClick={() => setActiveTab('contracts')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'contracts'
                ? 'bg-white text-sadat-navy shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            اتفاقيات وعقود التحقق المؤسسي ({contracts.length})
          </button>
        </div>
      </div>

      {/* ── TAB 1: INDIVIDUAL REQUESTS ──────────────────────────────────── */}
      {activeTab === 'requests' && (
        <>
          {/* Filter Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="font-bold text-slate-600 shrink-0">تصفية حسب الحالة:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
              >
                <option value="">جميع الحالات</option>
                <option value="verified">تم التحقق بنجاح (Verified)</option>
                <option value="pending_payment">بانتظار السداد (Pending Payment)</option>
                <option value="not_found">غير مقيدة بالسجلات (Not Found)</option>
                <option value="revoked">ملغاة (Revoked)</option>
              </select>
            </div>

            <div className="w-full sm:w-80">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') fetchVerifications();
                }}
                placeholder="بحث برقم السيريال، اسم المرشح، أو المرجع..."
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="py-20 text-center text-slate-400 text-xs">جاري تحميل استعلامات الشركات...</div>
            ) : requests.length === 0 ? (
              <div className="py-16 text-center text-slate-400">
                <Building2 className="w-12 h-12 mx-auto mb-2 opacity-30" />
                <p className="text-sm font-semibold">لا توجد طلبات تحقق مطابقة</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-bold">
                      <th className="py-3.5 px-4">رقم المرجع</th>
                      <th className="py-3.5 px-4">جهة العمل / نوع المستعلم</th>
                      <th className="py-3.5 px-4">الرقم التسلسلي للشهادة</th>
                      <th className="py-3.5 px-4">اسم المرشح المستعلم عنه</th>
                      <th className="py-3.5 px-4">الرسوم والسداد</th>
                      <th className="py-3.5 px-4">نتيجة التحقق</th>
                      <th className="py-3.5 px-4 text-center">التفاصيل</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {requests.map((req) => (
                      <tr key={req._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          {req.referenceNumber}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-800">
                          {req.companyId?.companyName || (req.requesterType === 'public_visitor' ? 'زائر عام (FawryPay)' : 'جهة معتمدة')}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-sadat-navy">
                          {req.certificateSerialNumber}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-700">
                          {req.candidateName}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                              req.paymentStatus === 'contract_allowance'
                                ? 'bg-indigo-100 text-indigo-800'
                                : req.paymentStatus === 'completed'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {req.paymentStatus === 'contract_allowance'
                              ? 'عقد مؤسسي (رصيد باقة)'
                              : `${req.feeAmount} ج.م (${req.paymentStatus === 'completed' ? 'مسدد' : 'معلق'})`}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={req.verificationStatus} size="sm" />
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => setSelectedReq(req)}
                            className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors text-[11px] inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>معاينة</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── TAB 2: INSTITUTIONAL CONTRACTS ──────────────────────────────── */}
      {activeTab === 'contracts' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-base text-slate-900 font-cairo">
                اتفاقيات الفحص الجماعي والتعاقدات المؤسسية للشركات
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                تتيح للشركات المعتمدة فحص الشهادات بموجب باقات رصيد سنوية محددة مع خصم تشجيعي وبدون سداد فردي لكل عملية
              </p>
            </div>
            <button
              onClick={fetchContracts}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 self-start md:self-auto transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تحديث القائمة</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="py-20 text-center text-slate-400 text-xs">جاري تحميل العقود المؤسسية...</div>
            ) : contracts.length === 0 ? (
              <div className="py-16 text-center text-slate-400">
                <FileCheck className="w-12 h-12 mx-auto mb-2 opacity-30" />
                <p className="text-sm font-semibold">لا توجد اتفاقيات أو عقود مؤسسية مسجلة حالياً</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-bold">
                      <th className="py-3.5 px-4">رقم العقد</th>
                      <th className="py-3.5 px-4">الشركة / جهة التوظيف</th>
                      <th className="py-3.5 px-4">سجل تجاري / ترخيص</th>
                      <th className="py-3.5 px-4">حالة الاتفاقية</th>
                      <th className="py-3.5 px-4">الحصة المستهلكة</th>
                      <th className="py-3.5 px-4">سريان العقد</th>
                      <th className="py-3.5 px-4 text-center">إجراءات الإدارة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {contracts.map((c) => (
                      <tr key={c.companyId} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          {c.contractNumber || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{c.companyName}</div>
                          <div className="text-[10px] text-slate-500 font-sans">{c.contactEmail}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-600">
                          {c.commercialRegistration || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full font-bold text-[11px] ${
                              c.status === 'active'
                                ? 'bg-emerald-100 text-emerald-800'
                                : c.status === 'pending_approval'
                                ? 'bg-amber-100 text-amber-800'
                                : c.status === 'suspended'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {c.status === 'active'
                              ? 'نشط وساري'
                              : c.status === 'pending_approval'
                              ? 'بانتظار الموافقة'
                              : c.status === 'suspended'
                              ? 'موقوف مؤقتاً'
                              : c.status === 'exhausted'
                              ? 'الحصة مستنفذة'
                              : c.status === 'expired'
                              ? 'منتهي الصلاحية'
                              : 'غير مفعل'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-800">
                            {c.usedAllowance} / {c.totalAllowance} فحص
                          </div>
                          <div className="w-24 bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
                            <div
                              className="bg-indigo-600 h-full rounded-full"
                              style={{
                                width: `${Math.min(100, (c.usedAllowance / (c.totalAllowance || 1)) * 100)}%`,
                              }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-500">
                          {c.endDate ? new Date(c.endDate).toLocaleDateString('ar-EG') : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {c.status === 'pending_approval' && (
                              <button
                                onClick={() => {
                                  setSelectedCompany(c);
                                  setContractAction('approve');
                                  setTotalAllowance(c.totalAllowance || 100);
                                  setDiscountedFee(c.discountedFeePerCheck || 250);
                                }}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] transition-colors"
                              >
                                اعتماد العقد
                              </button>
                            )}

                            {c.status === 'active' && (
                              <button
                                onClick={() => {
                                  setSelectedCompany(c);
                                  setContractAction('suspend');
                                }}
                                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg font-bold text-[11px] transition-colors"
                              >
                                إيقاف مؤقت
                              </button>
                            )}

                            {c.status === 'suspended' && (
                              <button
                                onClick={() => {
                                  setSelectedCompany(c);
                                  setContractAction('activate');
                                }}
                                className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg font-bold text-[11px] transition-colors"
                              >
                                إعادة تفعيل
                              </button>
                            )}

                            <button
                              onClick={() => {
                                setSelectedCompany(c);
                                setContractAction('renew');
                                setTotalAllowance(c.totalAllowance || 100);
                              }}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-[11px] transition-colors"
                            >
                              تجديد / شحن
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Contract Action Modal ────────────────────────────────────────── */}
      {selectedCompany && contractAction && (
        <Modal
          isOpen={true}
          onClose={() => {
            setSelectedCompany(null);
            setContractAction(null);
          }}
          title={
            contractAction === 'approve'
              ? `اعتماد الاتفاقية المؤسسية: ${selectedCompany.companyName}`
              : contractAction === 'renew'
              ? `تجديد رصيد الاتفاقية: ${selectedCompany.companyName}`
              : contractAction === 'suspend'
              ? `إيقاف الاتفاقية: ${selectedCompany.companyName}`
              : `إعادة تفعيل الاتفاقية: ${selectedCompany.companyName}`
          }
          description="تحديد شروط الباقة والحصة المعتمدة للتحقق التلقائي للشركات"
          maxWidth="md"
        >
          <form onSubmit={handleContractActionSubmit} className="space-y-4 text-xs font-arabic">
            {actionError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-bold">
                {actionError}
              </div>
            )}
            {actionSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl font-bold">
                {actionSuccess}
              </div>
            )}

            {(contractAction === 'approve' || contractAction === 'renew') && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      حصة الفحوصات (Allowance):
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={5000}
                      value={totalAllowance}
                      onChange={(e) => setTotalAllowance(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-slate-300 font-mono text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      مدة السريان (شهور):
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={36}
                      value={durationMonths}
                      onChange={(e) => setDurationMonths(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-slate-300 font-mono text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    سعر الفحص التشجيعي المتعاقد عليه (ج.م):
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={350}
                    value={discountedFee}
                    onChange={(e) => setDiscountedFee(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-300 font-mono text-slate-900"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    السعر الرسمي للتحقق الفردي هو ٣٥٠ ج.م للشهادة الواحدة.
                  </p>
                </div>
              </>
            )}

            {contractAction === 'suspend' && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900">
                سيؤدي الإيقاف المؤقت إلى منع الشركة من استخدام رصيد الاتفاقية لإجراء عمليات التحقق المباشرة حتى يتم رفع الإيقاف.
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                ملاحظات أو قرار مجلس الإدارة:
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="رقم محضر الجلسة أو شروط خاصة..."
                className="w-full p-2.5 rounded-xl border border-slate-300 text-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setSelectedCompany(null);
                  setContractAction(null);
                }}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={isSubmittingAction}
                className="px-5 py-2 bg-sadat-navy text-white font-bold rounded-xl hover:bg-sadat-navyDark disabled:opacity-50"
              >
                {isSubmittingAction ? 'جاري المعالجة...' : 'تأكيد الإجراء'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Details Modal */}
      {selectedReq && (
        <Modal
          isOpen={!!selectedReq}
          onClose={() => setSelectedReq(null)}
          title={`تفاصيل استعلام التحقق: ${selectedReq.referenceNumber}`}
          description={`الجهة المستعلمة: ${selectedReq.companyId?.companyName || 'مستعلم عام'}`}
          maxWidth="md"
        >
          <div className="space-y-4 text-xs font-arabic">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <div>السيريال المستعلم عنه: <strong className="font-mono text-sadat-navy">{selectedReq.certificateSerialNumber}</strong></div>
              <div>اسم المرشح: <strong className="text-slate-800">{selectedReq.candidateName}</strong></div>
              <div>الغرض: <span>{selectedReq.purpose}</span></div>
              <div>تاريخ الطلب: <span>{new Date(selectedReq.createdAt).toLocaleString('ar-EG')}</span></div>
              <div>حالة السداد: <strong className="text-emerald-700">{selectedReq.paymentStatus}</strong></div>
            </div>

            {selectedReq.resultSnapshot && (
              <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-800 block mb-1">النتيجة المصادق عليها:</span>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div>الاسم المسجل: <strong>{selectedReq.resultSnapshot.studentNameAr || '—'}</strong></div>
                  <div>الكلية: <strong>{selectedReq.resultSnapshot.facultyAr || '—'}</strong></div>
                  <div>التقدير: <strong className="text-emerald-700">{selectedReq.resultSnapshot.gradeEquivalentAr || '—'}</strong></div>
                  <div>دفعة التخرج: <strong>{selectedReq.resultSnapshot.graduationYear || '—'}</strong></div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedReq(null)}
                className="px-4 py-2 bg-sadat-navy text-white font-bold rounded-xl hover:bg-sadat-navyDark"
              >
                إغلاق
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
