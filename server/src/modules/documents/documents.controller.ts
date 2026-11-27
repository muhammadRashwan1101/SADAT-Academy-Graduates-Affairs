import { Request, Response, NextFunction } from 'express';
import { DocumentRecord } from '../../models/Document';
import { Graduate } from '../../models/Graduate';
import { Clearance } from '../../models/Clearance';
import { BadRequestError, NotFoundError, ForbiddenError } from '../../utils/errors';
import { recordAuditLog } from '../../utils/helpers';
import { Notification } from '../../models/Notification';
import { User } from '../../models/User';
import { ClearanceService } from '../clearance/clearance.service';
import path from 'path';
import fs from 'fs';

const clearanceService = new ClearanceService();

export class DocumentsController {
  async upload(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        throw new BadRequestError('يرجى اختيار ملف لرفعه');
      }

      const { documentType, title, uploadReason } = req.body;
      if (!documentType || !title) {
        throw new BadRequestError('نوع المستند وعنوانه مطلوبان');
      }

      let ownerId = req.user!.userId;
      let ownerType: 'graduate' | 'company' | 'admin' = 'admin';
      let graduateRecord: any = null;

      if (req.user!.role === 'student') {
        const grad = await Graduate.findOne({ userId: req.user!.userId });
        if (!grad) {
          throw new NotFoundError('ملف الخريج غير موجود');
        }
        ownerId = grad._id.toString();
        ownerType = 'graduate';
        graduateRecord = grad;
      }

      const relativeUrl = `/uploads/documents/${req.file.filename}`;

      const trimmedReason = typeof uploadReason === 'string' && uploadReason.trim() ? uploadReason.trim() : undefined;

      const doc = await DocumentRecord.create({
        ownerId,
        ownerType,
        documentType,
        title,
        uploadReason: trimmedReason,
        originalFileName: req.file.originalname,
        filePath: req.file.path,
        fileUrl: relativeUrl,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        reviewStatus: 'pending',
      });

      await recordAuditLog({
        actorId: req.user!.userId,
        actorRole: req.user!.role,
        action: 'DOCUMENT_UPLOADED',
        entityType: 'DocumentRecord',
        entityId: doc._id.toString(),
        notes: `Uploaded document ${title} (${documentType})`,
      });

      // ── Notify all admins and department reviewers of new pending document ──
      if (ownerType === 'graduate' && graduateRecord) {
        const adminUsers = await User.find({
          role: { $in: ['admin', 'department_reviewer'] },
          accountStatus: 'active',
        }).select('_id');

        if (adminUsers.length > 0) {
          const graduateName = graduateRecord.personalInformation?.fullNameAr || 'خريج';
          const studentId = graduateRecord.studentId;
          const notificationsToCreate = adminUsers.map((admin) => ({
            recipientId: admin._id,
            title: 'مستند جديد يتطلب المراجعة',
            message: `رفع الخريج ${graduateName} (${studentId}) مستنداً جديداً: "${title}" من نوع "${documentType}"${trimmedReason ? ` — سبب الرفع: ${trimmedReason}` : ''}. يرجى المراجعة والاعتماد.`,
            type: 'info' as const,
            relatedEntity: {
              entityType: 'DocumentRecord',
              entityId: doc._id.toString(),
            },
            link: `/admin/graduates?search=${studentId}`,
          }));
          await Notification.insertMany(notificationsToCreate);
        }
      }

      res.status(201).json({
        success: true,
        message: 'تم رفع المستند بنجاح وهو قيد المراجعة الإدارية',
        data: doc,
      });
    } catch (err) {
      next(err);
    }
  }

  // ── Admin: get all pending documents with graduate info ─────────────────
  async getPendingDocuments(req: Request, res: Response, next: NextFunction) {
    try {
      const { status = 'pending', page = '1', limit = '20' } = req.query;
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const skip = (pageNum - 1) * limitNum;

      const filter: any = { ownerType: 'graduate' };
      if (status !== 'all') {
        filter.reviewStatus = status;
      }

      const [docs, total, pendingCount] = await Promise.all([
        DocumentRecord.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
        DocumentRecord.countDocuments(filter),
        DocumentRecord.countDocuments({ ownerType: 'graduate', reviewStatus: 'pending' }),
      ]);

      // Enrich with graduate info
      const enriched = await Promise.all(
        docs.map(async (doc) => {
          const grad = await Graduate.findById(doc.ownerId).select(
            'studentId personalInformation clearanceId'
          );
          return {
            ...doc.toObject(),
            graduate: grad
              ? {
                  _id: grad._id,
                  studentId: grad.studentId,
                  fullNameAr: grad.personalInformation?.fullNameAr,
                  fullNameEn: grad.personalInformation?.fullNameEn,
                  clearanceId: grad.clearanceId,
                }
              : null,
          };
        })
      );

      res.json({
        success: true,
        data: { documents: enriched, total, pendingCount, page: pageNum, totalPages: Math.ceil(total / limitNum) },
      });
    } catch (err) {
      next(err);
    }
  }

  // ── Admin: review document AND optionally auto-update linked clearance ──
  async reviewWithClearance(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { status, comment, clearanceDept, clearanceId } = req.body;

      const validStatuses = ['approved', 'rejected', 'needs_correction'];
      if (!validStatuses.includes(status)) {
        throw new BadRequestError('حالة المراجعة غير صحيحة');
      }
      if ((status === 'rejected' || status === 'needs_correction') && (!comment || !comment.trim())) {
        throw new BadRequestError('سبب الرفض أو طلب التصحيح إلزامي');
      }

      const doc = await DocumentRecord.findById(id);
      if (!doc) throw new NotFoundError('المستند غير موجود');

      const prevStatus = doc.reviewStatus;
      const docStatus = status === 'needs_correction' ? 'rejected' : status;
      doc.reviewStatus = docStatus as any;
      doc.reviewedBy = req.user!.userId as any;
      doc.reviewedByName = req.user!.name;
      doc.reviewedAt = new Date();
      doc.reviewComment = comment || (status === 'approved' ? 'تم الاعتماد والتحقق الرسمي' : '');
      await doc.save();

      // ── Auto-update clearance stage if approved ────────────────────────
      let clearanceResult: any = null;
      if (status === 'approved' && clearanceDept && clearanceId) {
        try {
          clearanceResult = await clearanceService.updateStageStatus({
            clearanceId,
            department: clearanceDept,
            newStatus: 'approved',
            comments: `تمت الموافقة تلقائياً بعد اعتماد المستند: ${doc.title}`,
            reviewerId: req.user!.userId,
            reviewerName: req.user!.name,
            reviewerRole: req.user!.role,
            reviewerDept: req.user!.department,
          });
        } catch (e: any) {
          console.error('[DocumentReview] Clearance auto-update failed:', e.message);
          clearanceResult = { error: e.message };
        }
      }

      // ── Notify graduate ────────────────────────────────────────────────
      if (doc.ownerType === 'graduate') {
        const grad = await Graduate.findById(doc.ownerId);
        if (grad) {
          const notifMap: Record<string, { title: string; msg: string; type: 'success' | 'warning' | 'error' }> = {
            approved: {
              title: 'تم اعتماد المستند الرسمي',
              msg: `تم اعتماد مستندك "${doc.title}" بنجاح من قبل إدارة شؤون الخريجين.`,
              type: 'success',
            },
            needs_correction: {
              title: 'مطلوب تصحيح المستند',
              msg: `يتطلب مستندك "${doc.title}" تصحيحاً أو إعادة رفع. ملاحظة الإدارة: ${comment}`,
              type: 'warning',
            },
            rejected: {
              title: 'تنبيه: تم رفض المستند',
              msg: `تم رفض مستندك "${doc.title}". السبب: ${comment}`,
              type: 'error',
            },
          };
          const notif = notifMap[status];
          if (notif) {
            await Notification.create({
              recipientId: grad.userId,
              title: notif.title,
              message: notif.msg,
              type: notif.type,
              relatedEntity: { entityType: 'DocumentRecord', entityId: doc._id.toString() },
            });
          }
        }
      }

      await recordAuditLog({
        actorId: req.user!.userId,
        actorRole: req.user!.role,
        action: 'DOCUMENT_REVIEWED',
        entityType: 'DocumentRecord',
        entityId: doc._id.toString(),
        previousState: { status: prevStatus },
        newState: { status, comment, clearanceDept, clearanceId },
      });

      const autoUpdated = clearanceResult && !clearanceResult.error;
      res.json({
        success: true,
        message:
          status === 'approved'
            ? `تم اعتماد المستند بنجاح${autoUpdated ? ' وتم تحديث إخلاء الطرف تلقائياً' : ''}`
            : status === 'needs_correction'
            ? 'تم تسجيل طلب التصحيح وإشعار الخريج'
            : 'تم رفض المستند وتسجيل سبب الرفض',
        data: { document: doc, clearance: clearanceResult },
      });
    } catch (err) {
      next(err);
    }
  }

  async getMyDocuments(req: Request, res: Response, next: NextFunction) {
    try {
      let ownerId = req.user!.userId;
      if (req.user!.role === 'student') {
        const grad = await Graduate.findOne({ userId: req.user!.userId });
        if (grad) {
          ownerId = grad._id.toString();
        }
      }

      const docs = await DocumentRecord.find({ ownerId }).sort({ createdAt: -1 });
      res.json({ success: true, data: docs });
    } catch (err) {
      next(err);
    }
  }

  async getDocumentsByOwner(req: Request, res: Response, next: NextFunction) {
    try {
      const { ownerId } = req.params;
      const docs = await DocumentRecord.find({ ownerId }).sort({ createdAt: -1 });
      res.json({ success: true, data: docs });
    } catch (err) {
      next(err);
    }
  }

  async review(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { status, comment } = req.body;

      if (!['approved', 'rejected'].includes(status)) {
        throw new BadRequestError('حالة المراجعة يجب أن تكون approved أو rejected');
      }

      if (status === 'rejected' && (!comment || comment.trim().length === 0)) {
        throw new BadRequestError('سبب الرفض إلزامي عند رفض أي مستند');
      }

      const doc = await DocumentRecord.findById(id);
      if (!doc) {
        throw new NotFoundError('المستند غير موجود');
      }

      const prevStatus = doc.reviewStatus;
      doc.reviewStatus = status;
      doc.reviewedBy = req.user!.userId as any;
      doc.reviewedByName = req.user!.name;
      doc.reviewedAt = new Date();
      doc.reviewComment = comment || (status === 'approved' ? 'تم الاعتماد والتحقق الرسمي' : '');
      await doc.save();

      // Notify owner if graduate
      if (doc.ownerType === 'graduate') {
        const grad = await Graduate.findById(doc.ownerId);
        if (grad) {
          await Notification.create({
            recipientId: grad.userId,
            title: status === 'approved' ? 'تم اعتماد المستند الرسمي' : 'تنبيه: تم رفض المستند المرفوع',
            message: status === 'approved'
              ? `تم اعتماد مستندك (${doc.title}) بنجاح من قبل إدارة شؤون الخريجين.`
              : `تم رفض مستندك (${doc.title}). السبب: ${comment}`,
            type: status === 'approved' ? 'success' : 'warning',
            relatedEntity: { entityType: 'DocumentRecord', entityId: doc._id.toString() },
          });
        }
      }

      await recordAuditLog({
        actorId: req.user!.userId,
        actorRole: req.user!.role,
        action: 'DOCUMENT_REVIEWED',
        entityType: 'DocumentRecord',
        entityId: doc._id.toString(),
        previousState: { status: prevStatus },
        newState: { status, comment },
      });

      res.json({
        success: true,
        message: status === 'approved' ? 'تم اعتماد المستند بنجاح' : 'تم رفض المستند وتسجيل سبب الرفض',
        data: doc,
      });
    } catch (err) {
      next(err);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const doc = await DocumentRecord.findById(id);
      if (!doc) {
        throw new NotFoundError('المستند غير موجود');
      }

      if (req.user!.role === 'student') {
        const grad = await Graduate.findOne({ userId: req.user!.userId });
        if (!grad || doc.ownerId.toString() !== grad._id.toString()) {
          throw new ForbiddenError('لا يمكنك حذف مستند غير تابع لك');
        }
        if (doc.reviewStatus === 'approved') {
          throw new BadRequestError('لا يمكن حذف مستند تم اعتماده رسمياً');
        }
      }

      // Remove physical file safely if exists
      if (fs.existsSync(doc.filePath)) {
        try {
          fs.unlinkSync(doc.filePath);
        } catch (e) {
          console.warn('Could not remove physical file:', e);
        }
      }

      await DocumentRecord.findByIdAndDelete(id);

      res.json({ success: true, message: 'تم حذف المستند بنجاح' });
    } catch (err) {
      next(err);
    }
  }
}

