import { Request, Response, NextFunction } from 'express';
import { User } from '../../models/User';
import { AuditLog } from '../../models/AuditLog';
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
}

