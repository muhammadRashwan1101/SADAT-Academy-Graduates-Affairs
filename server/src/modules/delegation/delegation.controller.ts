import { Request, Response, NextFunction } from 'express';
import { DelegationRequest } from '../../models/DelegationRequest';
import { Graduate } from '../../models/Graduate';
import { Notification } from '../../models/Notification';
import { BadRequestError, NotFoundError, ForbiddenError } from '../../utils/errors';
import { recordAuditLog } from '../../utils/helpers';
import { z } from 'zod';

export const createDelegationSchema = z.object({
  body: z.object({
    representativeName: z.string().min(5, 'اسم الوكيل أو المندوب مطلوب ثلاثياً على الأقل'),
    representativeNationalId: z.string().length(14, 'الرقم القومي للوكيل يجب أن يتكون من 14 رقماً'),
    representativePhone: z.string().min(10, 'رقم هاتف الوكيل مطلوب'),
    relationship: z.string().min(2, 'صلة القرابة أو الصفة القانونية مطلوبة'),
    reason: z.string().min(5, 'سبب التفويض مطلوب'),
    powerOfAttorneyDocumentId: z.string().optional(),
  }),
});

export const reviewDelegationSchema = z.object({
  body: z.object({
    status: z.enum(['approved', 'rejected']),
    comments: z.string().optional(),
  }),
});

export class DelegationController {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const graduate = await Graduate.findOne({ userId: req.user!.userId });
      if (!graduate) {
        throw new NotFoundError('سجل الخريج غير موجود');
      }

      const { representativeName, representativeNationalId, representativePhone, relationship, reason, powerOfAttorneyDocumentId } =
        req.body;

      const delegation = await DelegationRequest.create({
        graduateId: graduate._id,
        studentId: graduate.studentId,
        representativeName,
        representativeNationalId,
        representativePhone,
        relationship,
        reason,
        powerOfAttorneyDocumentId,
        status: 'pending',
      });

      await recordAuditLog({
        actorId: req.user!.userId,
        actorRole: 'student',
        action: 'DELEGATION_REQUEST_CREATED',
        entityType: 'DelegationRequest',
        entityId: delegation._id.toString(),
        notes: `Created delegation for representative ${representativeName}`,
      });

      res.status(201).json({
        success: true,
        message: 'تم تقديم طلب التفويض لاستلام الشهادة بنجاح وهو قيد المراجعة الإدارية',
        data: delegation,
      });
    } catch (err) {
      next(err);
    }
  }

  async getMyDelegations(req: Request, res: Response, next: NextFunction) {
    try {
      const graduate = await Graduate.findOne({ userId: req.user!.userId });
      if (!graduate) {
        throw new NotFoundError('سجل الخريج غير موجود');
      }
      const delegations = await DelegationRequest.find({ graduateId: graduate._id })
        .populate('powerOfAttorneyDocumentId')
        .sort({ createdAt: -1 });

      res.json({ success: true, data: delegations });
    } catch (err) {
      next(err);
    }
  }

  async listForAdmin(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, search, page, limit } = req.query;
      const pageNum = page ? parseInt(page as string, 10) : 1;
      const limitNum = limit ? parseInt(limit as string, 10) : 15;
      const skip = (pageNum - 1) * limitNum;

      const filter: any = {};
      if (status) {
        filter.status = status;
      }
      if (search) {
        const regex = new RegExp((search as string).trim(), 'i');
        filter.$or = [{ studentId: regex }, { representativeName: regex }, { representativeNationalId: regex }];
      }

      const [delegations, total] = await Promise.all([
        DelegationRequest.find(filter)
          .populate('graduateId')
          .populate('powerOfAttorneyDocumentId')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limitNum),
        DelegationRequest.countDocuments(filter),
      ]);

      res.json({
        success: true,
        data: {
          delegations,
          total,
          page: pageNum,
          totalPages: Math.ceil(total / limitNum),
        },
      });
    } catch (err) {
      next(err);
    }
  }

  async review(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { status, comments } = req.body;

      if (status === 'rejected' && (!comments || comments.trim().length === 0)) {
        throw new BadRequestError('سبب الرفض إلزامي عند رفض طلب التفويض');
      }

      const delegation = await DelegationRequest.findById(id);
      if (!delegation) {
        throw new NotFoundError('طلب التفويض غير موجود');
      }

      const prevStatus = delegation.status;
      delegation.status = status;
      delegation.reviewedBy = req.user!.userId as any;
      delegation.reviewedByName = req.user!.name;
      delegation.reviewedAt = new Date();
      delegation.reviewComments = comments || '';
      await delegation.save();

      // Notify Graduate
      const grad = await Graduate.findById(delegation.graduateId);
      if (grad) {
        await Notification.create({
          recipientId: grad.userId,
          title: status === 'approved' ? 'تمت الموافقة على طلب التفويض' : 'تم رفض طلب التفويض',
          message: status === 'approved'
            ? `تم اعتماد تفويض السيد/ة (${delegation.representativeName}) لاستلام شهادتك.`
            : `تم رفض طلب التفويض لاستلام الشهادة. السبب: ${comments}`,
          type: status === 'approved' ? 'success' : 'error',
          relatedEntity: { entityType: 'DelegationRequest', entityId: delegation._id.toString() },
        });
      }

      await recordAuditLog({
        actorId: req.user!.userId,
        actorRole: 'admin',
        action: 'DELEGATION_REVIEWED',
        entityType: 'DelegationRequest',
        entityId: delegation._id.toString(),
        previousState: { status: prevStatus },
        newState: { status, comments },
      });

      res.json({
        success: true,
        message: status === 'approved' ? 'تم اعتماد طلب التفويض بنجاح' : 'تم رفض طلب التفويض',
        data: delegation,
      });
    } catch (err) {
      next(err);
    }
  }
}

