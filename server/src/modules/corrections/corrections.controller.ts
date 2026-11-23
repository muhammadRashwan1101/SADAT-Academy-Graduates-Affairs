import { Request, Response, NextFunction } from 'express';
import { CorrectionRequest } from '../../models/CorrectionRequest';
import { Graduate } from '../../models/Graduate';
import { Notification } from '../../models/Notification';
import { BadRequestError, NotFoundError, ForbiddenError } from '../../utils/errors';
import { recordAuditLog } from '../../utils/helpers';
import { z } from 'zod';

export const createCorrectionSchema = z.object({
  body: z.object({
    fieldToCorrect: z.string().min(1, 'الحقل المراد تصحيحه مطلوب'),
    fieldLabel: z.string().min(1, 'اسم البيان بالعربية مطلوب'),
    existingValue: z.string().min(1, 'القيمة الحالية المسجلة مطلوبة'),
    requestedValue: z.string().min(1, 'القيمة الصحيحة المطلوبة'),
    reason: z.string().min(5, 'سبب طلب التصحيح مطلوب'),
    evidenceDocumentId: z.string().optional(),
  }),
});

export const reviewCorrectionSchema = z.object({
  body: z.object({
    status: z.enum(['escalated', 'approved', 'rejected']),
    assignedAuthority: z.string().optional(),
    decisionNotes: z.string().optional(),
  }),
});

export class CorrectionsController {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const graduate = await Graduate.findOne({ userId: req.user!.userId });
      if (!graduate) {
        throw new NotFoundError('سجل الخريج غير موجود');
      }

      const { fieldToCorrect, fieldLabel, existingValue, requestedValue, reason, evidenceDocumentId } = req.body;

      const correction = await CorrectionRequest.create({
        graduateId: graduate._id,
        studentId: graduate.studentId,
        fieldToCorrect,
        fieldLabel,
        existingValue,
        requestedValue,
        reason,
        evidenceDocumentId,
        status: 'pending',
        assignedAuthority: 'الإدارة العامة لشؤون الخريجين والشهادات',
      });

      await recordAuditLog({
        actorId: req.user!.userId,
        actorRole: 'student',
        action: 'DATA_CORRECTION_REQUESTED',
        entityType: 'CorrectionRequest',
        entityId: correction._id.toString(),
        notes: `Requested correction for ${fieldLabel}: ${existingValue} -> ${requestedValue}`,
      });

      res.status(201).json({
        success: true,
        message: 'تم رفع طلب تصحيح البيانات بنجاح وسوف يتم مراجعته وتصعيده للجهة المختصة للاعتماد',
        data: correction,
      });
    } catch (err) {
      next(err);
    }
  }

  async getMyCorrections(req: Request, res: Response, next: NextFunction) {
    try {
      const graduate = await Graduate.findOne({ userId: req.user!.userId });
      if (!graduate) {
        throw new NotFoundError('سجل الخريج غير موجود');
      }
      const corrections = await CorrectionRequest.find({ graduateId: graduate._id })
        .populate('evidenceDocumentId')
        .sort({ createdAt: -1 });

      res.json({ success: true, data: corrections });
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
        filter.$or = [{ studentId: regex }, { fieldLabel: regex }, { requestedValue: regex }];
      }

      const [corrections, total] = await Promise.all([
        CorrectionRequest.find(filter)
          .populate('graduateId')
          .populate('evidenceDocumentId')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limitNum),
        CorrectionRequest.countDocuments(filter),
      ]);

      res.json({
        success: true,
        data: {
          corrections,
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
      const { status, assignedAuthority, decisionNotes } = req.body;

      const correction = await CorrectionRequest.findById(id);
      if (!correction) {
        throw new NotFoundError('طلب تصحيح البيانات غير موجود');
      }

      const prevStatus = correction.status;
      correction.status = status;
      if (assignedAuthority) {
        correction.assignedAuthority = assignedAuthority;
      }
      correction.decisionNotes = decisionNotes || '';
      correction.reviewedBy = req.user!.userId as any;
      correction.reviewedByName = req.user!.name;
      correction.reviewedAt = new Date();

      // If APPROVED by authority: Apply the correction directly to the official Graduate record!
      if (status === 'approved') {
        const graduate = await Graduate.findById(correction.graduateId);
        if (!graduate) {
          throw new NotFoundError('سجل الخريج المرتبط غير موجود');
        }

        // Apply path update dynamically
        const fieldPath = correction.fieldToCorrect;
        const previousOfficialVal = (graduate as any).get(fieldPath);

        (graduate as any).set(fieldPath, correction.requestedValue);
        await graduate.save();

        correction.appliedAt = new Date();
        correction.appliedBy = req.user!.userId as any;

        await recordAuditLog({
          actorId: req.user!.userId,
          actorRole: req.user!.role,
          action: 'OFFICIAL_RECORD_UPDATED_VIA_CORRECTION',
          entityType: 'Graduate',
          entityId: graduate._id.toString(),
          previousState: { [fieldPath]: previousOfficialVal },
          newState: { [fieldPath]: correction.requestedValue },
          notes: `Updated ${fieldPath} following approval of correction request ${correction._id}`,
        });
      }

      await correction.save();

      // Notify Graduate
      const grad = await Graduate.findById(correction.graduateId);
      if (grad) {
        let title = 'تحديث بشأن طلب تصحيح البيانات';
        let msg = `تحديث لطلب تصحيح بيان (${correction.fieldLabel}): ${decisionNotes || status}`;
        if (status === 'approved') {
          title = 'تم اعتماد تصحيح البيانات رسمياً';
          msg = `تم اعتماد تصحيح بيان (${correction.fieldLabel}) بنجاح وتحديث السجل الأكاديمي الرسمي.`;
        } else if (status === 'escalated') {
          title = 'تم تصعيد طلب التصحيح للمجلس المختص';
          msg = `تم تصعيد طلب تصحيح (${correction.fieldLabel}) إلى (${correction.assignedAuthority}) للبت والاعتماد.`;
        } else if (status === 'rejected') {
          title = 'تم رفض طلب تصحيح البيانات';
          msg = `تم رفض طلب تصحيح بيان (${correction.fieldLabel}). السبب: ${decisionNotes}`;
        }

        await Notification.create({
          recipientId: grad.userId,
          title,
          message: msg,
          type: status === 'approved' ? 'success' : status === 'rejected' ? 'error' : 'info',
          relatedEntity: { entityType: 'CorrectionRequest', entityId: correction._id.toString() },
        });
      }

      await recordAuditLog({
        actorId: req.user!.userId,
        actorRole: 'admin',
        action: 'CORRECTION_REQUEST_REVIEWED',
        entityType: 'CorrectionRequest',
        entityId: correction._id.toString(),
        previousState: { status: prevStatus },
        newState: { status, assignedAuthority, decisionNotes },
      });

      res.json({
        success: true,
        message:
          status === 'approved'
            ? 'تم اعتماد التصحيح وتحديث السجل الأكاديمي الرسمي بنجاح'
            : status === 'escalated'
            ? 'تم تصعيد الطلب للمجلس المختص'
            : 'تم تسجيل قرار الرفض',
        data: correction,
      });
    } catch (err) {
      next(err);
    }
  }
}

