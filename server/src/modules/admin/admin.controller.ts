import { Request, Response, NextFunction } from 'express';
import { User } from '../../models/User';
import { AuditLog } from '../../models/AuditLog';
import { Graduate } from '../../models/Graduate';
import { CertificateRequest } from '../../models/CertificateRequest';
import { Clearance } from '../../models/Clearance';
import { VerificationRequest } from '../../models/VerificationRequest';
import { Company } from '../../models/Company';
import { LocalAuthenticationAdapter } from '../../integrations/AuthenticationAdapter';
import { BadRequestError, NotFoundError } from '../../utils/errors';
import { recordAuditLog } from '../../utils/helpers';
import { z } from 'zod';

const authAdapter = new LocalAuthenticationAdapter();

export const createUserSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'الاسم الكامل مطلوب'),
    email: z.string().email('بريد إلكتروني صالح مطلوب'),
    password: z.string().min(6, 'كلمة المرور يجب ألا تقل عن 6 أحرف'),
    role: z.enum(['admin', 'department_reviewer']),
    department: z.enum(['student_affairs', 'finance', 'library', 'military_education']).optional(),
  }),
});

export class AdminController {
  async listUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const { role } = req.query;
      const filter: any = {};
      if (role) {
        filter.role = role;
      } else {
        filter.role = { $in: ['admin', 'department_reviewer'] };
      }

      const users = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 });
      res.json({ success: true, data: users });
    } catch (err) {
      next(err);
    }
  }

  async createUser(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, email, password, role, department } = req.body;

      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) {
        throw new BadRequestError('البريد الإلكتروني مسجل بالفعل');
      }

      if (role === 'department_reviewer' && !department) {
        throw new BadRequestError('يجب تحديد القسم الإداري لمراجع القسم');
      }

      const passwordHash = await authAdapter.hashPassword(password);
      const user = await User.create({
        name,
        email: email.toLowerCase(),
        passwordHash,
        role,
        department: role === 'department_reviewer' ? department : undefined,
        accountStatus: 'active',
      });

      await recordAuditLog({
        actorId: req.user!.userId,
        actorRole: 'admin',
        action: 'ADMIN_USER_CREATED',
        entityType: 'User',
        entityId: user._id.toString(),
        notes: `Created administrative user ${name} (${role})`,
      });

      res.status(201).json({
        success: true,
        message: 'تم إنشاء الحساب الإداري بنجاح',
        data: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.department,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async toggleUserStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const user = await User.findById(id);
      if (!user) {
        throw new NotFoundError('المستخدم غير موجود');
      }

      const newStatus = user.accountStatus === 'active' ? 'suspended' : 'active';
      user.accountStatus = newStatus;
      await user.save();

      await recordAuditLog({
        actorId: req.user!.userId,
        actorRole: 'admin',
        action: 'USER_STATUS_TOGGLED',
        entityType: 'User',
        entityId: user._id.toString(),
        notes: `Changed status to ${newStatus}`,
      });

      res.json({
        success: true,
        message: `تم تحديث حالة الحساب إلى ${newStatus === 'active' ? 'نشط' : 'معطل'}`,
        data: user,
      });
    } catch (err) {
      next(err);
    }
  }

  async getAuditLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const { action, entityType, limit = 50 } = req.query;
      const filter: any = {};
      if (action) filter.action = action;
      if (entityType) filter.entityType = entityType;

      const logs = await AuditLog.find(filter)
        .sort({ timestamp: -1 })
        .limit(parseInt(limit as string, 10));

      res.json({ success: true, data: logs });
    } catch (err) {
      next(err);
    }
  }

  async globalSearch(req: Request, res: Response, next: NextFunction) {
    try {
      const q = ((req.query.q as string) || '').trim();
      if (!q || q.length < 2) {
        return res.json({
          success: true,
          data: {
            query: q,
            totalResults: 0,
            students: [],
            certificateRequests: [],
            clearances: [],
            verifications: [],
            companies: [],
          },
        });
      }

      const regex = new RegExp(q, 'i');

      // 1. Matching students (by studentId, nationalId, name, or student email)
      const matchingUsers = await User.find({ email: regex, role: 'student' }).select('_id');
      const userIds = matchingUsers.map((u) => u._id);

      const studentFilter: any = {
        $or: [
          { 'personalInformation.fullNameAr': regex },
          { 'personalInformation.fullNameEn': regex },
          { studentId: regex },
          { nationalId: regex },
          ...(userIds.length > 0 ? [{ userId: { $in: userIds } }] : []),
        ],
      };

      const [students, certificateRequests, clearances, verifications, companies] = await Promise.all([
        Graduate.find(studentFilter)
          .populate('userId', 'email')
          .select('studentId nationalId personalInformation academicInformation verificationStatus')
          .limit(6),
        CertificateRequest.find({
          $or: [
            { studentId: regex },
            { requestReference: regex },
            { certificateType: regex },
            { requestStatus: regex },
          ],
        })
          .populate('graduateId', 'personalInformation.fullNameAr')
          .select('studentId requestReference certificateType requestStatus deliveryMethod createdAt')
          .sort({ createdAt: -1 })
          .limit(6),
        Clearance.find({
          $or: [{ studentId: regex }, { overallStatus: regex }],
        })
          .populate('graduateId', 'personalInformation.fullNameAr')
          .select('studentId overallStatus stages updatedAt')
          .limit(6),
        VerificationRequest.find({
          $or: [
            { referenceNumber: regex },
            { certificateSerialNumber: regex },
            { candidateName: regex },
            { verificationStatus: regex },
          ],
        })
          .populate('companyId', 'companyName')
          .select('referenceNumber certificateSerialNumber candidateName companyId verificationStatus createdAt')
          .sort({ createdAt: -1 })
          .limit(6),
        Company.find({
          $or: [
            { companyName: regex },
            { registrationNumber: regex },
            { contactEmail: regex },
          ],
        })
          .select('companyName registrationNumber accountStatus contactEmail')
          .limit(6),
      ]);

      const totalResults =
        students.length +
        certificateRequests.length +
        clearances.length +
        verifications.length +
        companies.length;

      res.json({
        success: true,
        data: {
          query: q,
          totalResults,
          students: students.map((s) => ({
            id: s._id,
            studentId: s.studentId,
            title: s.personalInformation?.fullNameAr || s.studentId,
            subtitle: `${s.studentId} • ${s.academicInformation?.department || s.academicInformation?.faculty || ''} (${s.academicInformation?.graduationYear || ''})`,
            email: (s.userId as any)?.email,
            status: s.verificationStatus,
            url: `/admin/graduates?openStudentId=${encodeURIComponent(s.studentId)}`,
          })),
          certificateRequests: certificateRequests.map((r) => ({
            id: r._id,
            studentId: r.studentId,
            title: `طلب شهادة (${r.certificateType})`,
            subtitle: `طالب: ${r.studentId} • مرجع: ${r.requestReference || ''}`,
            status: r.requestStatus,
            url: `/admin/requests?search=${encodeURIComponent(r.studentId)}`,
          })),
          clearances: clearances.map((c) => ({
            id: c._id,
            studentId: c.studentId,
            title: `إخلاء طرف (${c.studentId})`,
            subtitle: `الحالة: ${c.overallStatus}`,
            status: c.overallStatus,
            url: `/admin/clearance?search=${encodeURIComponent(c.studentId)}`,
          })),
          verifications: verifications.map((v) => {
            const comp = v.companyId as any;
            return {
              id: v._id,
              referenceNumber: v.referenceNumber,
              title: `طلب تحقق (${comp?.companyName || v.candidateName || 'فردي / جهة خارجية'})`,
              subtitle: `مرجع: ${v.referenceNumber} • سيريال: ${v.certificateSerialNumber}`,
              status: v.verificationStatus,
              url: `/admin/verifications?search=${encodeURIComponent(v.referenceNumber)}`,
            };
          }),
          companies: companies.map((comp) => ({
            id: comp._id,
            title: comp.companyName,
            subtitle: `سجل: ${comp.registrationNumber} • ${comp.accountStatus}`,
            status: comp.accountStatus,
            url: `/admin/verifications?search=${encodeURIComponent(comp.companyName)}`,
          })),
        },
      });
    } catch (err) {
      next(err);
    }
  }
}

