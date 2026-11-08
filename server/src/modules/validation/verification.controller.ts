import { Request, Response, NextFunction } from 'express';
import { Certificate } from '../../models/Certificate';
import { VerificationRequest } from '../../models/VerificationRequest';
import { Company } from '../../models/Company';
import { Payment } from '../../models/Payment';
import { MockPaymentAdapter } from '../../integrations/PaymentAdapter';
import { config } from '../../config/env';
import { BadRequestError, NotFoundError, ForbiddenError } from '../../utils/errors';
import { generateRequestReference, recordAuditLog } from '../../utils/helpers';
import { ICertificateVerificationResult } from '../../../../shared/types';
import { z } from 'zod';

const paymentAdapter = new MockPaymentAdapter();

export const companyVerificationSchema = z.object({
  body: z.object({
    certificateSerialNumber: z.string().min(5, 'الرقم التسلسلي للشهادة مطلوب'),
    candidateName: z.string().min(3, 'اسم المرشح أو المتقدم للوظيفة مطلوب'),
    purpose: z.string().min(3, 'الغرض من الاستعلام مطلوب (توظيف، اعتماد، ترقية...)'),
  }),
});

export class VerificationController {
  /**
   * Public or QR-scanned Verification Lookup (Workflow G)
   * Sanitized: Never exposes nationalId, phone, address, or internal remarks!
   */
  async publicVerify(req: Request, res: Response, next: NextFunction) {
    try {
      const serialNumber = (req.params.serialNumber || '').trim().toUpperCase();
      if (!serialNumber) {
        throw new BadRequestError('الرقم التسلسلي للشهادة مطلوب');
      }

      const certificate = await Certificate.findOne({ serialNumber });

      if (!certificate) {
        return res.status(404).json({
          success: false,
          status: 'not_found',
          message: 'الشهادة غير مقيدة أو غير معتمدة بسجلات أكاديمية السادات للعلوم الإدارية.',
          data: {
            serialNumber,
            isAuthentic: false,
            status: 'not_found',
          },
        });
      }

      if (certificate.verificationStatus === 'revoked') {
        return res.json({
          success: true,
          status: 'revoked',
          message: 'تنبيه رسمي: هذه الشهادة تم إلغاؤها من قبل إدارة شؤون الخريجين ولا يعتد بها.',
          data: {
            serialNumber: certificate.serialNumber,
            status: 'revoked',
            isAuthentic: false,
            revocationReason: certificate.revocationReason || 'ملغاة بقرار إداري',
            revokedAt: certificate.revokedAt,
          },
        });
      }

      if (certificate.verificationStatus === 'superseded') {
        return res.json({
          success: true,
          status: 'superseded',
          message: 'تنبيه: هذه الشهادة تم استبدالها بنسخة أحدث صادرة رسمياً.',
          data: {
            serialNumber: certificate.serialNumber,
            status: 'superseded',
            isAuthentic: false,
            supersededBy: certificate.supersededBySerialNumber,
          },
        });
      }

      // Valid Certificate Public Payload (Sanitized)
      const result: ICertificateVerificationResult = {
        serialNumber: certificate.serialNumber,
        status: certificate.verificationStatus,
        certificateType: certificate.certificateType,
        certificateTitleAr: certificate.certificateTitleAr,
        certificateTitleEn: certificate.certificateTitleEn,
        studentNameAr: certificate.snapshot.studentNameAr,
        studentNameEn: certificate.snapshot.studentNameEn,
        studentId: certificate.studentId,
        facultyAr: certificate.snapshot.facultyAr,
        facultyEn: 'Faculty of Management Sciences',
        specializationAr: certificate.snapshot.departmentAr,
        specializationEn: certificate.snapshot.departmentAr,
        graduationYear: certificate.snapshot.graduationYear,
        graduationRound: certificate.snapshot.graduationRound,
        gradeEquivalentAr: certificate.snapshot.gradeEquivalent,
        gradeEquivalentEn: certificate.snapshot.gradeEquivalent,
        issueDate: certificate.issueDate.toISOString(),
        issuingAuthority: 'أكاديمية السادات للعلوم الإدارية - الإدارة العامة لشؤون الخريجين',
        verificationUrl: certificate.verificationUrl,
        isAuthentic: true,
      };

      await recordAuditLog({
        actorId: 'ANONYMOUS_PUBLIC',
        actorRole: 'public',
        action: 'PUBLIC_CERTIFICATE_VERIFIED',
        entityType: 'Certificate',
        entityId: certificate._id.toString(),
        notes: `Looked up ${serialNumber} from IP ${req.ip}`,
        ipAddress: req.ip,
      });

      return res.json({
        success: true,
        status: 'valid',
        message: 'تم التحقق بنجاح: الشهادة صحيحة ومعتمدة رسمياً ومطابقة لسجلات الأكاديمية.',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Company Workflow H: Submit verification request
   */
  async submitCompanyRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const company = await Company.findOne({ userId: req.user!.userId });
      if (!company) {
        throw new NotFoundError('ملف جهة العمل غير مسجل بالنظام');
      }

      const { certificateSerialNumber, candidateName, purpose } = req.body;
      const refNumber = generateRequestReference('VFY');
      const feeAmount = config.officialVerificationFeeEgp;

      // Create Payment Intent via PaymentAdapter
      const paymentIntent = await paymentAdapter.createPaymentIntent(refNumber, feeAmount, 'EGP');

      const payment = await Payment.create({
        companyId: company._id,
        amount: feeAmount,
        currency: 'EGP',
        providerReference: paymentIntent.paymentIntentId,
        paymentMethod: 'e_payment_gateway',
        status: 'pending',
      });

      const verificationReq = await VerificationRequest.create({
        companyId: company._id,
        certificateSerialNumber: certificateSerialNumber.trim().toUpperCase(),
        candidateName: candidateName.trim(),
        purpose: purpose.trim(),
        referenceNumber: refNumber,
        feeAmount,
        paymentStatus: 'pending',
        paymentId: payment._id,
        verificationStatus: 'pending_payment',
      });

      payment.verificationRequestId = verificationReq._id as any;
      await payment.save();

      await recordAuditLog({
        actorId: req.user!.userId,
        actorRole: 'company',
        action: 'COMPANY_VERIFICATION_SUBMITTED',
        entityType: 'VerificationRequest',
        entityId: verificationReq._id.toString(),
        notes: `Company ${company.companyName} requested verification for ${certificateSerialNumber}`,
      });

      res.status(201).json({
        success: true,
        message: 'تم إنشاء طلب التحقق بنجاح. يرجى سداد الرسوم المقررة للمتابعة.',
        data: {
          verificationRequest: verificationReq,
          payment: {
            paymentIntentId: paymentIntent.paymentIntentId,
            amount: feeAmount,
            currency: 'EGP',
            provider: paymentIntent.provider,
            simulatedGatewayAvailable: config.simulatePayments,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Process / Confirm payment & perform verification lookup
   */
  async confirmPaymentAndVerify(req: Request, res: Response, next: NextFunction) {
    try {
      const { requestId } = req.params;
      const company = await Company.findOne({ userId: req.user!.userId });
      if (!company) {
        throw new NotFoundError('ملف جهة العمل غير مسجل');
      }

      const vReq = await VerificationRequest.findById(requestId);
      if (!vReq || vReq.companyId.toString() !== company._id.toString()) {
        throw new ForbiddenError('لا يمكنك الوصول لطلب شركة أخرى');
      }

      if (vReq.paymentStatus === 'completed') {
        return res.json({
          success: true,
          message: 'تم تأكيد السداد وإجراء التحقق مسبقاً',
          data: vReq,
        });
      }

      const payment = await Payment.findById(vReq.paymentId);
      if (!payment) {
        throw new NotFoundError('سجل السداد غير موجود');
      }

      // Simulate payment confirmation via Adapter
      const paymentConfirmation = await paymentAdapter.simulateDirectConfirmation(payment.providerReference);
      if (!paymentConfirmation.success) {
        throw new BadRequestError('فشلت عملية تأكيد السداد من مزود الخدمة');
      }

      payment.status = 'completed';
      payment.transactionId = paymentConfirmation.transactionId;
      payment.confirmedAt = paymentConfirmation.confirmedAt;
      await payment.save();

      vReq.paymentStatus = 'completed';

      // Now perform the authorized verification check
      const cert = await Certificate.findOne({ serialNumber: vReq.certificateSerialNumber });
      if (!cert) {
        vReq.verificationStatus = 'not_found';
        vReq.resultSnapshot = {
          serialNumber: vReq.certificateSerialNumber,
          isAuthentic: false,
          status: 'not_found',
          notes: 'الرقم التسلسلي غير موجود بسجلات الخريجين',
        } as any;
      } else if (cert.verificationStatus === 'revoked') {
        vReq.verificationStatus = 'revoked';
        vReq.resultSnapshot = {
          serialNumber: cert.serialNumber,
          isAuthentic: false,
          status: 'revoked',
          notes: `الشهادة ملغاة رسمياً: ${cert.revocationReason || ''}`,
        } as any;
      } else if (cert.verificationStatus === 'superseded') {
        vReq.verificationStatus = 'superseded';
        vReq.resultSnapshot = {
          serialNumber: cert.serialNumber,
          isAuthentic: false,
          status: 'superseded',
          notes: 'الشهادة مستبدلة بنسخة أحدث',
        } as any;
      } else {
        vReq.verificationStatus = 'verified';
        vReq.resultSnapshot = {
          serialNumber: cert.serialNumber,
          status: cert.verificationStatus,
          certificateType: cert.certificateType,
          certificateTitleAr: cert.certificateTitleAr,
          certificateTitleEn: cert.certificateTitleEn,
          studentNameAr: cert.snapshot.studentNameAr,
          studentNameEn: cert.snapshot.studentNameEn,
          studentId: cert.studentId,
          facultyAr: cert.snapshot.facultyAr,
          facultyEn: 'Faculty of Management Sciences',
          specializationAr: cert.snapshot.departmentAr,
          specializationEn: cert.snapshot.departmentAr,
          graduationYear: cert.snapshot.graduationYear,
          graduationRound: cert.snapshot.graduationRound,
          gradeEquivalentAr: cert.snapshot.gradeEquivalent,
          gradeEquivalentEn: cert.snapshot.gradeEquivalent,
          issueDate: cert.issueDate.toISOString(),
          issuingAuthority: 'أكاديمية السادات للعلوم الإدارية',
          verificationUrl: cert.verificationUrl,
          isAuthentic: true,
        };
      }

      vReq.completedAt = new Date();
      await vReq.save();

      await recordAuditLog({
        actorId: req.user!.userId,
        actorRole: 'company',
        action: 'COMPANY_VERIFICATION_COMPLETED',
        entityType: 'VerificationRequest',
        entityId: vReq._id.toString(),
        notes: `Completed verification for ${vReq.certificateSerialNumber} with status ${vReq.verificationStatus}`,
      });

      res.json({
        success: true,
        message: 'تم تأكيد السداد وإظهار نتيجة التحقق المعتمدة بنجاح',
        data: vReq,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Company view its own verification history
   */
  async getCompanyHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const company = await Company.findOne({ userId: req.user!.userId });
      if (!company) {
        throw new NotFoundError('ملف جهة العمل غير مسجل');
      }

      const list = await VerificationRequest.find({ companyId: company._id })
        .populate('paymentId')
        .sort({ createdAt: -1 });

      res.json({ success: true, data: list });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Admin view all verification requests
   */
  async listForAdmin(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, search, page, limit } = req.query;
      const pageNum = page ? parseInt(page as string, 10) : 1;
      const limitNum = limit ? parseInt(limit as string, 10) : 15;
      const skip = (pageNum - 1) * limitNum;

      const filter: any = {};
      if (status) {
        filter.verificationStatus = status;
      }
      if (search) {
        const regex = new RegExp((search as string).trim(), 'i');
        filter.$or = [{ certificateSerialNumber: regex }, { candidateName: regex }, { referenceNumber: regex }];
      }

      const [requests, total] = await Promise.all([
        VerificationRequest.find(filter)
          .populate('companyId')
          .populate('paymentId')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limitNum),
        VerificationRequest.countDocuments(filter),
      ]);

      res.json({
        success: true,
        data: {
          requests,
          total,
          page: pageNum,
          totalPages: Math.ceil(total / limitNum),
        },
      });
    } catch (err) {
      next(err);
    }
  }
}
