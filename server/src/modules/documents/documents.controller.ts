import { Request, Response, NextFunction } from 'express';
import { DocumentRecord } from '../../models/Document';
import { Graduate } from '../../models/Graduate';
import { BadRequestError, NotFoundError, ForbiddenError } from '../../utils/errors';
import { recordAuditLog } from '../../utils/helpers';
import { Notification } from '../../models/Notification';
import { User } from '../../models/User';
import path from 'path';
import fs from 'fs';

export class DocumentsController {
  async upload(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        throw new BadRequestError('يرجى اختيار ملف لرفعه');
      }

      const { documentType, title } = req.body;
      if (!documentType || !title) {
        throw new BadRequestError('نوع المستند وعنوانه مطلوبان');
      }

      let ownerId = req.user!.userId;
      let ownerType: 'graduate' | 'company' | 'admin' = 'admin';

      if (req.user!.role === 'student') {
        const grad = await Graduate.findOne({ userId: req.user!.userId });
        if (!grad) {
          throw new NotFoundError('ملف الخريج غير موجود');
        }
        ownerId = grad._id.toString();
        ownerType = 'graduate';
      }

      const relativeUrl = `/uploads/documents/${req.file.filename}`;

      const doc = await DocumentRecord.create({
        ownerId,
        ownerType,
        documentType,
        title,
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

      res.status(201).json({
        success: true,
        message: 'تم رفع المستند بنجاح وهو قيد المراجعة الإدارية',
        data: doc,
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
