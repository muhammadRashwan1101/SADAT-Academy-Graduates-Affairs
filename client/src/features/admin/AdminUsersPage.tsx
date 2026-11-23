import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Modal } from '../../components/common/Modal';
import {
  Users,
  UserPlus,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Building,
} from 'lucide-react';

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Create User Modal
  const [isOpenCreate, setIsOpenCreate] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'department_reviewer'>('department_reviewer');
  const [department, setDepartment] = useState<'student_affairs' | 'finance' | 'library' | 'military_education'>('student_affairs');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/admin/users');
      if (res.data.success) {
        setUsers(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await api.post('/admin/users', {
        name,
        email,
        password,
        role,
        department: role === 'department_reviewer' ? department : undefined,
      });

      if (res.data.success) {
        setIsOpenCreate(false);
        setName('');
        setEmail('');
        setPassword('');
        fetchUsers();
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'فشل إنشاء المستخدم الإداري.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (userId: string) => {
    try {
      const res = await api.patch(`/admin/users/${userId}/toggle-status`);
      if (res.data.success) {
        fetchUsers();
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'فشل تحديث الحالة');
    }
  };

  const getDeptLabel = (dept?: string) => {
    switch (dept) {
      case 'student_affairs':
        return 'شؤون الطلاب والامتحانات';
      case 'finance':
        return 'الحسابات والخزينة';
      case 'library':
        return 'المكتبة المركزية والأبحاث';
      case 'military_education':
        return 'إدارة التربية العسكرية';
      default:
        return 'صلاحيات عامة';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div>
          <h2 className="text-2xl font-black text-sadat-navy tracking-tight">
            إدارة المستخدمين الإداريين والصلاحيات
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            إدارة حسابات مسؤولي الخريجين ومراجعي الأقسام الأربعة وتخصيص الصلاحيات
          </p>
        </div>

        <button
          onClick={() => {
            setIsOpenCreate(true);
            setErrorMsg(null);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-sadat-navy text-white text-xs font-bold rounded-xl hover:bg-sadat-navyDark transition-colors shadow-sm"
        >
          <UserPlus className="w-4 h-4" />
          <span>إضافة مسؤول أو مراجع جديد</span>
        </button>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center text-slate-400 text-xs">جاري تحميل المستخدمين الإداريين...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-bold">
                  <th className="py-3.5 px-4">الاسم الكامل</th>
                  <th className="py-3.5 px-4">البريد الإلكتروني الرسمي</th>
                  <th className="py-3.5 px-4">الدور الوظيفي</th>
                  <th className="py-3.5 px-4">القسم الإداري المفوض</th>
                  <th className="py-3.5 px-4">حالة الحساب</th>
                  <th className="py-3.5 px-4 text-center">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">{u.name}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">{u.email}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-800">
                        {u.role === 'admin' ? 'مدير إدارة الخريجين' : 'مراجع قسم إداري'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {getDeptLabel(u.department)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                          u.accountStatus === 'active'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {u.accountStatus === 'active' ? 'نشط ومفعل' : 'معطل'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleToggleStatus(u._id)}
                        className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors text-[11px]"
                      >
                        {u.accountStatus === 'active' ? 'تعطيل الحساب' : 'تفعيل الحساب'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create User Modal */}
      {isOpenCreate && (
        <Modal
          isOpen={isOpenCreate}
          onClose={() => setIsOpenCreate(false)}
          title="إضافة حساب إداري جديد"
          description="إنشاء حساب مدير شؤون خريجين أو مراجع قسم إداري لإخلاء الطرف"
          maxWidth="md"
        >
          <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">الاسم الكامل واللقب:</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="أ.د. / أ. ..."
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">البريد الإلكتروني الأكاديمي:</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@sadat.edu.eg"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 font-sans"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">كلمة المرور الابتدائية:</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 font-sans"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">الدور الوظيفي:</label>
              <select
                value={role}
                onChange={(e: any) => setRole(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
              >
                <option value="department_reviewer">مراجع قسم إداري (إخلاء طرف متخصص)</option>
                <option value="admin">مدير إدارة شؤون الخريجين (صلاحيات كاملة)</option>
              </select>
            </div>

            {role === 'department_reviewer' && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">القسم المفوض بمراجعته:</label>
                <select
                  value={department}
                  onChange={(e: any) => setDepartment(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sadat-navy outline-none text-slate-900 bg-white"
                >
                  <option value="student_affairs">شؤون الطلاب والامتحانات</option>
                  <option value="finance">الحسابات والخزينة</option>
                  <option value="library">المكتبة المركزية والأبحاث</option>
                  <option value="military_education">إدارة التربية العسكرية</option>
                </select>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsOpenCreate(false)}
                className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 bg-sadat-navy hover:bg-sadat-navyDark text-white font-bold rounded-xl transition-all shadow-sm disabled:opacity-50"
              >
                {isSubmitting ? 'جاري الإنشاء...' : 'إنشاء الحساب الإداري'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

