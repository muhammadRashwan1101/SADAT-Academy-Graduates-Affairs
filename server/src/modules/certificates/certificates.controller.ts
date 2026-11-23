import { Request, Response, NextFunction } from 'express';
import { CertificatesService } from './certificates.service';
import { z } from 'zod';
import { CertificateType, CertificateRequestStatus } from '../../../../shared/types';

const certificatesService = new CertificatesService();

export const requestCertificateSchema = z.object({
  body: z.object({
    certificateType: z.enum([
      'graduation_certificate_ar',
      'graduation_certificate_en',
      'detailed_transcript',
      'temporary_certificate',
      'wall_diploma',
    ]),
    numberOfCopies: z.number().int().min(1).max(10).optional(),
    deliveryMethod: z.enum(['digital', 'in_person', 'delegated']).optional(),
    purpose: z.string().optional(),
    submittedDocumentIds: z.array(z.string()).optional(),
  }),
});

export const reviewCertificateRequestSchema = z.object({
  body: z.object({
    decision: z.enum(['approved', 'rejected', 'action_required']),
    comments: z.string().optional(),
    autoIssue: z.boolean().optional(),
  }),
});

export const revokeCertificateSchema = z.object({
  body: z.object({
    reason: z.string().min(5, 'سبب إلغاء الشهادة إلزامي'),
  }),
});

export class CertificatesController {
  async requestCertificate(req: Request, res: Response, next: NextFunction) {
    try {
      const { certificateType, numberOfCopies, deliveryMethod, purpose, submittedDocumentIds } = req.body;
      const certRequest = await certificatesService.requestCertificate({
        userId: req.user!.userId,
        certificateType,
        numberOfCopies,
        deliveryMethod,
        purpose,
        submittedDocumentIds,
      });

      res.status(201).json({
        success: true,
        message: 'تم تقديم طلب الشهادة بنجاح وتم إرساله لإدارة شؤون الخريجين للمراجعة',
        data: certRequest,
      });
    } catch (err) {
      next(err);
    }
  }

  async getMyRequests(req: Request, res: Response, next: NextFunction) {
    try {
      const requests = await certificatesService.getMyRequests(req.user!.userId);
      res.json({ success: true, data: requests });
    } catch (err) {
      next(err);
    }
  }

  async getRequestById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const requestRecord = await certificatesService.getRequestById(id, req.user);
      res.json({ success: true, data: requestRecord });
    } catch (err) {
      next(err);
    }
  }

  async listRequestsForAdmin(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, type, search, page, limit } = req.query;
      const data = await certificatesService.listRequestsForAdmin({
        status: status as CertificateRequestStatus,
        certificateType: type as CertificateType,
        search: search as string,
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 15,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async reviewRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { decision, comments, autoIssue } = req.body;

      const result = await certificatesService.reviewRequest({
        requestId: id,
        decision,
        comments,
        adminId: req.user!.userId,
        adminName: req.user!.name,
        autoIssue: autoIssue !== false,
      });

      res.json({
        success: true,
        message: decision === 'approved' ? 'تمت الموافقة وإصدار الشهادة الرسمية بنجاح' : 'تم تسجيل قرار المراجعة',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async getMyIssuedCertificates(req: Request, res: Response, next: NextFunction) {
    try {
      const certificates = await certificatesService.getMyIssuedCertificates(req.user!.userId);
      res.json({ success: true, data: certificates });
    } catch (err) {
      next(err);
    }
  }

  async getCertificateById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const certificate = await certificatesService.getCertificateById(id, req.user);
      res.json({ success: true, data: certificate });
    } catch (err) {
      next(err);
    }
  }

  async listAllCertificates(req: Request, res: Response, next: NextFunction) {
    try {
      const { search, status, page, limit } = req.query;
      const data = await certificatesService.listAllCertificates({
        search: search as string,
        status: status as string,
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 15,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async revoke(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const cert = await certificatesService.revokeCertificate({
        certificateId: id,
        reason,
        adminId: req.user!.userId,
        adminName: req.user!.name,
      });

      res.json({
        success: true,
        message: 'تم إلغاء الشهادة الرسمية بنجاح وحفظ سبب الإلغاء في سجل التدقيق',
        data: cert,
      });
    } catch (err) {
      next(err);
    }
  }
}

