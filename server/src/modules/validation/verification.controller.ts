import { Request, Response, NextFunction } from 'express';
import { Certificate } from '../../models/Certificate';
import { VerificationRequest } from '../../models/VerificationRequest';
import { Company } from '../../models/Company';
import { Payment } from '../../models/Payment';
import { Notification } from '../../models/Notification';
import { User } from '../../models/User';
import { FawryPaymentAdapter } from '../../integrations/PaymentAdapter';
import { config } from '../../config/env';
import { BadRequestError, NotFoundError, ForbiddenError } from '../../utils/errors';
import { generateRequestReference, recordAuditLog } from '../../utils/helpers';
import { ICertificateVerificationResult } from '../../../../shared/types';
import { z } from 'zod';

const fawryAdapter = new FawryPaymentAdapter();

export const companyVerificationSchema = z.object({
  body: z.object({
    certificateSerialNumber: z.string().min(5, 'الرقم التسلسلي للشهادة مطلوب'),
    candidateName: z.string().min(3, 'اسم المرشح أو المتقدم للوظيفة مطلوب'),
    purpose: z.string().min(3, 'الغرض من الاستعلام مطلوب (توظيف، اعتماد، ترقية...)'),
  }),
});

export const contractRequestSchema = z.object({
  body: z.object({
    requestedQuota: z.number().min(5, 'أدنى حد للباقة التعاقدية هو 5 استعلامات'),
    planName: z.string().optional(),
    notes: z.string().optional(),
  }),
});

export class VerificationController {
  // ══════════════════════════════════════════════════════════════════════════
  // PUBLIC VERIFICATION & PAYMENT FLOW (FAWRY INTEGRATION)
  // ══════════════════════════════════════════════════════════════════════════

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
        return res.status(200).json({
          success: true,
          status: 'revoked',
          message: 'تنبيه: تم سحب أو إلغاء هذه الشهادة بموجب قرار إداري رسمي من أكاديمية السادات.',
          data: {
            serialNumber: certificate.serialNumber,
            isAuthentic: false,
            status: 'revoked',
            revokedAt: certificate.revokedAt,
            revocationReason: certificate.revocationReason,
          },
        });
      }

      const sanitizedResult: ICertificateVerificationResult = {
        serialNumber: certificate.serialNumber,
        isAuthentic: certificate.verificationStatus === 'valid',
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
        issuingAuthority: 'أكاديمية السادات للعلوم الإدارية',
        verificationUrl: certificate.verificationUrl,
      };

      return res.json({
        success: true,
        status: 'valid',
        message: 'تم التحقق من صحة الوثيقة: الشهادة أصلية وصادرة ومعتمدة رسمياً من أكاديمية السادات للعلوم الإدارية.',
        data: sanitizedResult,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Step 1: Check eligibility without disclosing student sensitive data
   */
  async checkPublicEligibility(req: Request, res: Response, next: NextFunction) {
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
            isEligible: false,
          },
        });
      }

      // Check fee amount
      const feeAmount = config.officialVerificationFeeEgp || 350;

      return res.json({
        success: true,
        message: 'تم العثور على قيد الشهادة بسجلات الأكاديمية وهي مؤهلة للمصادقة بعد سداد الرسوم.',
        data: {
          serialNumber: certificate.serialNumber,
          isEligible: true,
          feeAmount,
          currency: 'EGP',
          provider: 'FawryPay',
          verificationStatus: certificate.verificationStatus,
          issuingAuthority: 'أكاديمية السادات للعلوم الإدارية',
        },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Step 2: Initiate Payment Intent for public visitor
   */
  async initiatePublicPayment(req: Request, res: Response, next: NextFunction) {
    try {
      const { serialNumber, payerEmail, payerPhone } = req.body;
      const serial = (serialNumber || '').trim().toUpperCase();
      if (!serial) {
        throw new BadRequestError('الرقم التسلسلي للشهادة مطلوب لبدء السداد');
      }

      const certificate = await Certificate.findOne({ serialNumber: serial });
      if (!certificate) {
        throw new NotFoundError('الشهادة غير مسجلة بقواعد البيانات المركزية');
      }

      const feeAmount = config.officialVerificationFeeEgp || 350;
      const refNumber = generateRequestReference('PUB-PAY');

      // Create Payment Intent via Fawry Adapter
      const intent = await fawryAdapter.createPaymentIntent(refNumber, feeAmount, 'EGP', payerEmail);

      const payment = await Payment.create({
        payerType: 'public_visitor',
        payerEmail: payerEmail ? payerEmail.trim() : undefined,
        payerPhone: payerPhone ? payerPhone.trim() : undefined,
        certificateSerialNumber: serial,
        amount: feeAmount,
        currency: 'EGP',
        provider: 'fawry',
        providerReference: intent.paymentIntentId,
        paymentMethod: 'fawry_pay',
        status: 'pending',
        metadata: {
          fawryReferenceNumber: intent.fawryReferenceNumber,
          expiryDate: intent.expiryDate,
        },
      });

      res.status(201).json({
        success: true,
        message: 'تم إنشاء أمر الدفع عبر FawryPay بنجاح',
        data: {
          paymentIntentId: intent.paymentIntentId,
          fawryReferenceNumber: intent.fawryReferenceNumber,
          merchantRefNum: refNumber,
          amount: feeAmount,
          currency: 'EGP',
          provider: intent.provider,
          expiryDate: intent.expiryDate,
          serialNumber: serial,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Step 3: Server-side confirm payment and return full certificate verification result
   */
  async confirmPublicPaymentAndVerify(req: Request, res: Response, next: NextFunction) {
    try {
      const { paymentIntentId, simulateScenario = 'success' } = req.body;
      if (!paymentIntentId) {
        throw new BadRequestError('معرف أمر الدفع (paymentIntentId) مطلوب');
      }

      const payment = await Payment.findOne({ providerReference: paymentIntentId });
      if (!payment) {
        throw new NotFoundError('سجل عملية الدفع غير موجود');
      }

      const serial = payment.certificateSerialNumber;
      const certificate = await Certificate.findOne({ serialNumber: serial });
      if (!certificate) {
        throw new NotFoundError('سجل الشهادة المرتبط بعملية الدفع غير موجود');
      }

      // Idempotency check: if already completed, return existing verified result
      if (payment.status === 'completed' && payment.transactionId) {
        const cachedResult: ICertificateVerificationResult = {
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
          isAuthentic: certificate.verificationStatus === 'valid',
        };

        return res.json({
          success: true,
          status: certificate.verificationStatus,
          message: 'تم تأكيد السداد وإظهار نتيجة المصادقة مسبقاً',
          data: {
            payment: {
              transactionId: payment.transactionId,
              confirmedAt: payment.confirmedAt,
              amount: payment.amount,
              currency: payment.currency,
              provider: payment.provider,
            },
            result: cachedResult,
          },
        });
      }

      // Verify payment with Fawry Adapter
      const confirmation = await fawryAdapter.simulateDirectConfirmation(
        paymentIntentId,
        simulateScenario as 'success' | 'failure' | 'cancelled'
      );

      if (!confirmation.success) {
        payment.status = simulateScenario === 'cancelled' ? 'cancelled' : 'failed';
        await payment.save();

        return res.status(400).json({
          success: false,
          status: 'payment_failed',
          message: confirmation.failureReason || 'فشلت عملية السداد الإلكتروني. يرجى المحاولة مرة أخرى.',
          data: {
            paymentIntentId,
            status: payment.status,
          },
        });
      }

      // Successful payment
      payment.status = 'completed';
      payment.transactionId = confirmation.transactionId;
      payment.confirmedAt = confirmation.confirmedAt;
      await payment.save();

      // Sanitized Certificate Verification Result
      const verificationResult: ICertificateVerificationResult = {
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
        isAuthentic: certificate.verificationStatus === 'valid',
      };

      await recordAuditLog({
        actorId: 'ANONYMOUS_PUBLIC_PAID',
        actorRole: 'public',
        action: 'PUBLIC_VERIFICATION_PAID_AND_CONFIRMED',
        entityType: 'Certificate',
        entityId: certificate._id.toString(),
        notes: `Verified serial ${serial} after Fawry payment ${payment.transactionId}`,
        ipAddress: req.ip,
      });

      return res.json({
        success: true,
        status: certificate.verificationStatus,
        message: 'تم تأكيد السداد بنجاح عبر FawryPay وإصدار بيان المصادقة الرسمي المعتمد.',
        data: {
          payment: {
            transactionId: payment.transactionId,
            status: payment.status,
            confirmedAt: payment.confirmedAt,
            amount: payment.amount,
            currency: payment.currency,
            provider: 'FawryPay',
          },
          result: verificationResult,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // INSTITUTIONAL VERIFICATION — COMPANY CONTRACTS & ALLOWANCES
  // ══════════════════════════════════════════════════════════════════════════

  /**
   * Submit institutional agreement request
   */
  async requestInstitutionalContract(req: Request, res: Response, next: NextFunction) {
    try {
      const company = await Company.findOne({ userId: req.user!.userId });
      if (!company) {
        throw new NotFoundError('ملف جهة العمل غير مسجل بالنظام');
      }

      const { requestedQuota, planName, notes } = req.body;
      const contractNumber = `AGR-${Date.now().toString().slice(-6)}`;

      company.contract = {
        contractNumber,
        status: 'pending_approval',
        planName: planName || `باقة التحقق المؤسسي (${requestedQuota} استعلام)`,
        requestedQuota: parseInt(requestedQuota, 10),
        totalAllowance: 0,
        usedAllowance: 0,
        discountedFeePerCheck: 150, // Discounted institutional fee
        notes: notes ? notes.trim() : undefined,
        requestedAt: new Date(),
      };

      await company.save();

      // Notify Admins
      const admins = await User.find({ role: 'admin', accountStatus: 'active' }).select('_id');
      if (admins.length > 0) {
        const notifications = admins.map((a) => ({
          recipientId: a._id,
          title: 'طلب اتفاقية تحقق مؤسسي جديدة',
          message: `قدمت شركة "${company.companyName}" طلباً لاتفاقية تحقق مؤسسي بعدد (${requestedQuota}) استعلام. يرجى المراجعة والاعتماد.`,
          type: 'info' as const,
          relatedEntity: { entityType: 'Company', entityId: company._id.toString() },
          link: '/admin/verifications',
        }));
        await Notification.insertMany(notifications);
      }

      await recordAuditLog({
        actorId: req.user!.userId,
        actorRole: 'company',
        action: 'COMPANY_CONTRACT_REQUESTED',
        entityType: 'Company',
        entityId: company._id.toString(),
        notes: `Requested contract with quota ${requestedQuota}`,
      });

      res.status(201).json({
        success: true,
        message: 'تم إرسال طلب الاتفاقية المؤسسية بنجاح وهو قيد مراجعة إدارة شؤون الخريجين',
        data: company.contract,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Get current company contract status and usage allowance
   */
  async getCompanyContractStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const company = await Company.findOne({ userId: req.user!.userId });
      if (!company) {
        throw new NotFoundError('ملف جهة العمل غير مسجل');
      }

      const c: any = company.contract || { status: 'none', totalAllowance: 0, usedAllowance: 0 };
      const isExpired = c.endDate ? new Date() > new Date(c.endDate) : false;
      const remainingAllowance = Math.max(0, (c.totalAllowance || 0) - (c.usedAllowance || 0));

      res.json({
        success: true,
        data: {
          contract: c,
          isExpired,
          remainingAllowance,
          canVerifyUnderContract: c.status === 'active' && !isExpired && remainingAllowance > 0,
          hasActiveContract: c.status === 'active' && !isExpired && remainingAllowance > 0,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Company Workflow: Submit verification request with automatic contract allowance check
   */
  async submitCompanyRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const company = await Company.findOne({ userId: req.user!.userId });
      if (!company) {
        throw new NotFoundError('ملف جهة العمل غير مسجل بالنظام');
      }

      const { certificateSerialNumber, candidateName, purpose } = req.body;
      const refNumber = generateRequestReference('VFY');
      const serial = certificateSerialNumber.trim().toUpperCase();

      // Check if company has an active contract with remaining quota
      const c = company.contract;
      const isContractActive =
        c &&
        c.status === 'active' &&
        (!c.endDate || new Date() <= new Date(c.endDate)) &&
        (c.totalAllowance || 0) > (c.usedAllowance || 0);

      if (isContractActive) {
        // ATOMIC CONTRACT ALLOWANCE VERIFICATION (Zero individual payment needed!)
        company.contract!.usedAllowance = (company.contract!.usedAllowance || 0) + 1;
        await company.save();

        // Perform instant verification
        const cert = await Certificate.findOne({ serialNumber: serial });
        let vStatus: any = 'verified';
        let snapshot: any = null;

        if (!cert) {
          vStatus = 'not_found';
          snapshot = {
            serialNumber: serial,
            isAuthentic: false,
            status: 'not_found',
            notes: 'الرقم التسلسلي غير مسجل بسجلات الأكاديمية',
          };
        } else if (cert.verificationStatus === 'revoked') {
          vStatus = 'revoked';
          snapshot = {
            serialNumber: cert.serialNumber,
            isAuthentic: false,
            status: 'revoked',
            notes: `الشهادة ملغاة إدارياً: ${cert.revocationReason || ''}`,
          };
        } else if (cert.verificationStatus === 'superseded') {
          vStatus = 'superseded';
          snapshot = {
            serialNumber: cert.serialNumber,
            isAuthentic: false,
            status: 'superseded',
            notes: 'الشهادة مستبدلة بنسخة أحدث',
          };
        } else {
          vStatus = 'verified';
          snapshot = {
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

        const vReq = await VerificationRequest.create({
          companyId: company._id,
          certificateSerialNumber: serial,
          candidateName: candidateName.trim(),
          purpose: purpose.trim(),
          referenceNumber: refNumber,
          feeAmount: c.discountedFeePerCheck || 0,
          paymentStatus: 'contract_allowance',
          contractNumber: c.contractNumber,
          verificationStatus: vStatus,
          resultSnapshot: snapshot,
          completedAt: new Date(),
        });

        await recordAuditLog({
          actorId: req.user!.userId,
          actorRole: 'company',
          action: 'COMPANY_VERIFICATION_CONTRACT_DEDUCTED',
          entityType: 'VerificationRequest',
          entityId: vReq._id.toString(),
          notes: `Verified ${serial} using contract ${c.contractNumber}. Remaining: ${c.totalAllowance - c.usedAllowance}`,
        });

        return res.status(201).json({
          success: true,
          message: 'تم التحقق بنجاح وخصم الاستعلام من رصيد الباقة التعاقدية للشركة.',
          data: {
            verificationRequest: vReq,
            usedContractAllowance: true,
            paymentStatus: vReq.paymentStatus,
            verificationStatus: vReq.verificationStatus,
            remainingAllowance: c.totalAllowance - c.usedAllowance,
          },
        });
      }

      // If no contract or quota exhausted, standard single-payment intent flow
      const feeAmount = config.officialVerificationFeeEgp || 350;
      const paymentIntent = await fawryAdapter.createPaymentIntent(refNumber, feeAmount, 'EGP');

      const payment = await Payment.create({
        companyId: company._id,
        payerType: 'company',
        amount: feeAmount,
        currency: 'EGP',
        provider: 'fawry',
        providerReference: paymentIntent.paymentIntentId,
        paymentMethod: 'fawry_pay',
        status: 'pending',
        metadata: {
          fawryReferenceNumber: paymentIntent.fawryReferenceNumber,
        },
      });

      const verificationReq = await VerificationRequest.create({
        companyId: company._id,
        certificateSerialNumber: serial,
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

      res.status(201).json({
        success: true,
        message: 'تم إنشاء طلب التحقق بنجاح. يرجى سداد الرسوم المقررة للمتابعة أو الاشتراك في باقة مؤسسية.',
        data: {
          verificationRequest: verificationReq,
          usedContractAllowance: false,
          payment: {
            paymentIntentId: paymentIntent.paymentIntentId,
            fawryReferenceNumber: paymentIntent.fawryReferenceNumber,
            amount: feeAmount,
            currency: 'EGP',
            provider: paymentIntent.provider,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Process / Confirm payment & perform verification lookup for single company request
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

      if (vReq.paymentStatus === 'completed' || vReq.paymentStatus === 'contract_allowance') {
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

      const confirmation = await fawryAdapter.simulateDirectConfirmation(payment.providerReference);
      if (!confirmation.success) {
        throw new BadRequestError('فشلت عملية تأكيد السداد من مزود الخدمة');
      }

      payment.status = 'completed';
      payment.transactionId = confirmation.transactionId;
      payment.confirmedAt = confirmation.confirmedAt;
      await payment.save();

      vReq.paymentStatus = 'completed';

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
        notes: `Completed verification for ${vReq.certificateSerialNumber}`,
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

  // ══════════════════════════════════════════════════════════════════════════
  // ADMIN CONTRACT MANAGEMENT ENDPOINTS
  // ══════════════════════════════════════════════════════════════════════════

  /**
   * Admin list all institutional contracts
   */
  async listContractsForAdmin(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = req.query;
      const filter: any = {};
      if (status && status !== 'all') {
        filter['contract.status'] = status;
      } else {
        filter['contract.status'] = { $in: ['pending_approval', 'active', 'suspended', 'expired'] };
      }

      const companies = await Company.find(filter)
        .populate('userId', 'email name lastLogin')
        .sort({ 'contract.requestedAt': -1, updatedAt: -1 });

      const contracts = companies.map((c: any) => ({
        companyId: c._id.toString(),
        companyName: c.companyName,
        commercialRegistration: c.commercialRegistration,
        contactEmail: c.contactEmail,
        contractNumber: c.contract?.contractNumber,
        status: c.contract?.status || 'none',
        planName: c.contract?.planName,
        totalAllowance: c.contract?.totalAllowance || 0,
        usedAllowance: c.contract?.usedAllowance || 0,
        remainingAllowance: Math.max(0, (c.contract?.totalAllowance || 0) - (c.contract?.usedAllowance || 0)),
        discountedFeePerCheck: c.contract?.discountedFeePerCheck || 200,
        startDate: c.contract?.startDate,
        endDate: c.contract?.endDate,
        notes: c.contract?.notes,
        requestedAt: c.contract?.requestedAt,
      }));

      res.json({ success: true, data: { contracts, companies } });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Admin approve, suspend, renew, or modify company contract
   */
  async updateContractByAdmin(req: Request, res: Response, next: NextFunction) {
    try {
      const { companyId } = req.params;
      const { action, totalAllowance, durationMonths, notes, discountedFeePerCheck } = req.body;

      const company = await Company.findById(companyId);
      if (!company) {
        throw new NotFoundError('ملف الشركة غير موجود');
      }

      const contract: any = company.contract || { status: 'none', totalAllowance: 0, usedAllowance: 0 };
      const now = new Date();

      if (action === 'approve') {
        const allowance = parseInt(totalAllowance || contract.requestedQuota || 50, 10);
        const months = parseInt(durationMonths || 12, 10);
        const endDate = new Date(now);
        endDate.setMonth(endDate.getMonth() + months);

        company.contract = {
          contractNumber: contract.contractNumber || `AGR-${Date.now().toString().slice(-6)}`,
          status: 'active',
          planName: contract.planName || `باقة معتمدة (${allowance} استعلام)`,
          startDate: now,
          endDate,
          totalAllowance: allowance,
          usedAllowance: contract.usedAllowance || 0,
          discountedFeePerCheck: discountedFeePerCheck ? parseInt(discountedFeePerCheck, 10) : 150,
          notes: notes ? notes.trim() : contract.notes,
          approvedBy: req.user!.userId as any,
          approvedAt: now,
        };

        // Notify company
        await Notification.create({
          recipientId: company.userId,
          title: 'تم اعتماد اتفاقية التحقق المؤسسي',
          message: `تم اعتماد عقد التحقق المؤسسي لشركتكم برصيد (${allowance}) استعلام ساري حتى ${endDate.toLocaleDateString('ar-EG')}.`,
          type: 'success',
          relatedEntity: { entityType: 'Company', entityId: company._id.toString() },
          link: '/company/new-request',
        });
      } else if (action === 'suspend') {
        if (company.contract) {
          company.contract.status = 'suspended';
          company.contract.notes = notes || 'تم تجميد الاتفاقية مؤقتاً بقرار إداري';
        }
      } else if (action === 'renew') {
        const additionalAllowance = parseInt(totalAllowance || 50, 10);
        const months = parseInt(durationMonths || 12, 10);
        const endDate = new Date(now);
        endDate.setMonth(endDate.getMonth() + months);

        if (company.contract) {
          company.contract.status = 'active';
          company.contract.totalAllowance = (company.contract.totalAllowance || 0) + additionalAllowance;
          company.contract.startDate = now;
          company.contract.endDate = endDate;
          company.contract.approvedAt = now;
        }
      } else if (action === 'reject') {
        if (company.contract) {
          company.contract.status = 'none';
          company.contract.notes = notes || 'تم رفض طلب الاتفاقية';
        }

        await Notification.create({
          recipientId: company.userId,
          title: 'إشعار بخصوص طلب اتفاقية التحقق المؤسسي',
          message: `نعتذر عن عدم إمكانية اعتماد الاتفاقية في الوقت الحالي. الملاحظة: ${notes || 'قرار إداري'}`,
          type: 'warning',
          relatedEntity: { entityType: 'Company', entityId: company._id.toString() },
        });
      }

      await company.save();

      await recordAuditLog({
        actorId: req.user!.userId,
        actorRole: req.user!.role,
        action: `COMPANY_CONTRACT_${action.toUpperCase()}`,
        entityType: 'Company',
        entityId: company._id.toString(),
        notes: `Admin performed ${action} on company contract`,
      });

      res.json({
        success: true,
        message: 'تم تحديث حالة الاتفاقية المؤسسية بنجاح',
        data: company.contract,
      });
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
