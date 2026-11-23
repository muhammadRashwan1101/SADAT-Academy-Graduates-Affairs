import { CertificateRequest } from '../../models/CertificateRequest';
import { Certificate } from '../../models/Certificate';
import { Graduate } from '../../models/Graduate';
import { Clearance } from '../../models/Clearance';
import { Notification } from '../../models/Notification';
import { BadRequestError, NotFoundError, ForbiddenError, ConflictError } from '../../utils/errors';
import { generateCertificateSerialNumber, generateRequestReference, generateQrCodeDataUrl, recordAuditLog } from '../../utils/helpers';
import { VisualDigitalSignatureService } from '../../integrations/CertificateSigningService';
import { generateCertificatePdf } from './pdf.generator';
import { config } from '../../config/env';
import { CertificateRequestStatus, CertificateType } from '../../../../shared/types';

const signingService = new VisualDigitalSignatureService();

const CERTIFICATE_TYPE_LABELS: Record<CertificateType, { ar: string; en: string }> = {
  graduation_certificate_ar: { ar: 'شهادة التخرج باللغة العربية', en: 'Bachelor Graduation Certificate (Arabic)' },
  graduation_certificate_en: { ar: 'شهادة التخرج باللغة الإنجليزية', en: 'Bachelor Graduation Certificate (English)' },
  detailed_transcript: { ar: 'بيان درجات تفصيلي للسنوات الدراسية', en: 'Official Academic Transcript of Records' },
  temporary_certificate: { ar: 'شهادة تخرج مؤقتة / إفادة نجاح', en: 'Provisional Graduation Statement' },
  wall_diploma: { ar: 'الشهادة الجدارية الرسمية المعتمدة', en: 'Official Academic Wall Diploma' },
};

export class CertificatesService {
  async requestCertificate(params: {
    userId: string;
    certificateType: CertificateType;
    numberOfCopies?: number;
    deliveryMethod?: 'digital' | 'in_person' | 'delegated';
    purpose?: string;
    submittedDocumentIds?: string[];
  }) {
    const { userId, certificateType, numberOfCopies = 1, deliveryMethod = 'digital', purpose, submittedDocumentIds = [] } = params;

    const graduate = await Graduate.findOne({ userId });
    if (!graduate) {
      throw new NotFoundError('سجل الخريج غير موجود');
    }

    // Step 2 & 3: Mandatory clearance check
    const clearance = await Clearance.findOne({ graduateId: graduate._id });
    if (!clearance || clearance.overallStatus !== 'completed') {
      const pendingStages = clearance ? clearance.stages.filter((s) => s.status !== 'approved').map((s) => s.departmentNameAr) : ['جميع الأقسام'];
      throw new BadRequestError(
        `لا يمكنك طلب استخراج شهادة قبل استكمال إخلاء الطرف بالكامل. الأقسام المتبقية: ${pendingStages.join('، ')}`
      );
    }

    const requestReference = generateRequestReference('REQ');

    const certRequest = await CertificateRequest.create({
      graduateId: graduate._id,
      studentId: graduate.studentId,
      requestReference,
      certificateType,
      numberOfCopies,
      deliveryMethod,
      purpose,
      submittedDocumentIds,
      requestStatus: 'submitted',
    });

    await recordAuditLog({
      actorId: userId,
      actorRole: 'student',
      action: 'CERTIFICATE_REQUEST_SUBMITTED',
      entityType: 'CertificateRequest',
      entityId: certRequest._id.toString(),
      notes: `Requested ${certificateType} - Ref: ${requestReference}`,
    });

    return certRequest;
  }

  async getMyRequests(userId: string) {
    const graduate = await Graduate.findOne({ userId });
    if (!graduate) {
      throw new NotFoundError('سجل الخريج غير موجود');
    }

    return await CertificateRequest.find({ graduateId: graduate._id })
      .populate('submittedDocumentIds')
      .populate('issuedCertificateId')
      .sort({ createdAt: -1 });
  }

  async getRequestById(requestId: string, currentUser: any) {
    const reqRecord = await CertificateRequest.findById(requestId)
      .populate('graduateId')
      .populate('submittedDocumentIds')
      .populate('issuedCertificateId');

    if (!reqRecord) {
      throw new NotFoundError('طلب الشهادة غير موجود');
    }

    if (currentUser.role === 'student') {
      const grad = await Graduate.findOne({ userId: currentUser.userId });
      if (!grad || reqRecord.graduateId._id.toString() !== grad._id.toString()) {
        throw new ForbiddenError('لا يمكنك الاطلاع على طلب خريج آخر');
      }
    }

    return reqRecord;
  }

  async listRequestsForAdmin(query: {
    status?: CertificateRequestStatus;
    certificateType?: CertificateType;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = query.page || 1;
    const limit = query.limit || 15;
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (query.status) {
      filter.requestStatus = query.status;
    }
    if (query.certificateType) {
      filter.certificateType = query.certificateType;
    }
    if (query.search) {
      const regex = new RegExp(query.search.trim(), 'i');
      filter.$or = [{ requestReference: regex }, { studentId: regex }];
    }

    const [requests, total] = await Promise.all([
      CertificateRequest.find(filter)
        .populate('graduateId')
        .populate('submittedDocumentIds')
        .populate('issuedCertificateId')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      CertificateRequest.countDocuments(filter),
    ]);

    return {
      requests,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async reviewRequest(params: {
    requestId: string;
    decision: 'approved' | 'rejected' | 'action_required';
    comments?: string;
    adminId: string;
    adminName: string;
    autoIssue?: boolean;
  }) {
    const { requestId, decision, comments, adminId, adminName, autoIssue = true } = params;

    const reqRecord = await CertificateRequest.findById(requestId);
    if (!reqRecord) {
      throw new NotFoundError('طلب الشهادة غير موجود');
    }

    if (reqRecord.requestStatus === 'issued') {
      throw new BadRequestError('تم إصدار الشهادة بالفعل لهذا الطلب مسبقاً.');
    }

    if (decision === 'rejected' && (!comments || comments.trim().length === 0)) {
      throw new BadRequestError('سبب الرفض إلزامي عند رفض طلب الشهادة');
    }

    const prevStatus = reqRecord.requestStatus;
    reqRecord.requestStatus = decision;
    reqRecord.reviewedBy = adminId as any;
    reqRecord.reviewedByName = adminName;
    reqRecord.reviewedAt = new Date();
    reqRecord.reviewComments = comments || '';
    await reqRecord.save();

    const graduate = await Graduate.findById(reqRecord.graduateId);

    // If approved and autoIssue is true, generate and issue certificate
    let issuedCertificate: any = null;
    if (decision === 'approved' && autoIssue) {
      issuedCertificate = await this.issueCertificate({
        requestId: reqRecord._id.toString(),
        adminId,
        adminName,
      });
    } else {
      if (graduate) {
        await Notification.create({
          recipientId: graduate.userId,
          title: decision === 'approved' ? 'تمت الموافقة على طلب الشهادة' : 'تحديث بشأن طلب استخراج الشهادة',
          message: decision === 'approved'
            ? `تمت الموافقة على طلبك (${reqRecord.requestReference}) وهو الآن قيد الإصدار والطباعة الرسمية.`
            : `تحديث لطلبك (${reqRecord.requestReference}): ${comments}`,
          type: decision === 'approved' ? 'success' : 'warning',
          relatedEntity: { entityType: 'CertificateRequest', entityId: reqRecord._id.toString() },
        });
      }
    }

    await recordAuditLog({
      actorId: adminId,
      actorRole: 'admin',
      action: 'CERTIFICATE_REQUEST_REVIEWED',
      entityType: 'CertificateRequest',
      entityId: reqRecord._id.toString(),
      previousState: { status: prevStatus },
      newState: { status: decision, comments },
    });

    return { request: reqRecord, certificate: issuedCertificate };
  }

  async issueCertificate(params: { requestId: string; adminId: string; adminName: string }) {
    const { requestId, adminId, adminName } = params;

    const certRequest = await CertificateRequest.findById(requestId);
    if (!certRequest) {
      throw new NotFoundError('طلب الشهادة غير موجود');
    }

    if (certRequest.issuedCertificateId) {
      throw new ConflictError('تم إصدار شهادة رسمية مسبقاً لهذا الطلب.');
    }

    const graduate = await Graduate.findById(certRequest.graduateId);
    if (!graduate) {
      throw new NotFoundError('بيانات الخريج غير موجودة');
    }

    // Generate unique serial number
    const graduationYear = graduate.academicInformation.graduationYear || 2024;
    const serialNumber = generateCertificateSerialNumber(graduationYear, 'ADM');
    const verificationUrl = `${config.publicVerificationBaseUrl}/${serialNumber}`;

    // Generate QR code data URL
    const qrCodeDataUrl = await generateQrCodeDataUrl(verificationUrl);

    // Generate digital signature metadata & hash
    const signatureMetadata = await signingService.generateVisualSignatureBlock({
      serialNumber,
      studentId: graduate.studentId,
      studentNameAr: graduate.personalInformation.fullNameAr,
      facultyAr: graduate.academicInformation.faculty,
      graduationYear,
      adminId,
      adminName,
    });

    const certLabels = CERTIFICATE_TYPE_LABELS[certRequest.certificateType] || {
      ar: 'شهادة تخرج رسمية',
      en: 'Official Graduation Certificate',
    };

    // Generate PDF document
    const { filePath, relativeUrl } = await generateCertificatePdf({
      serialNumber,
      studentId: graduate.studentId,
      studentNameAr: graduate.personalInformation.fullNameAr,
      studentNameEn: graduate.personalInformation.fullNameEn,
      nationalId: graduate.nationalId,
      facultyAr: graduate.academicInformation.faculty,
      departmentAr: graduate.academicInformation.department,
      branchAr: graduate.academicInformation.branch,
      graduationYear,
      graduationRound: graduate.academicInformation.graduationRound,
      gradeEquivalent: graduate.academicInformation.gradeEquivalent,
      cumulativeGpa: graduate.academicInformation.cumulativeGpa,
      issueDate: new Date(),
      certificateType: certRequest.certificateType,
      certificateTitleAr: certLabels.ar,
      certificateTitleEn: certLabels.en,
      qrCodeDataUrl,
      verificationUrl,
      tamperProofHash: signatureMetadata.tamperProofHash,
      issuedByName: adminName,
    });

    // Create Certificate DB record
    const certificate = await Certificate.create({
      graduateId: graduate._id,
      studentId: graduate.studentId,
      certificateRequestId: certRequest._id,
      serialNumber,
      certificateType: certRequest.certificateType,
      certificateTitleAr: certLabels.ar,
      certificateTitleEn: certLabels.en,
      issueDate: new Date(),
      pdfPath: filePath,
      pdfUrl: relativeUrl,
      qrCodeDataUrl,
      verificationUrl,
      verificationStatus: 'valid',
      signingMethod: 'institutional_visual_hash',
      signingMetadata: {
        signatoryTitleAr: signatureMetadata.signatoryTitleAr,
        signatoryNameAr: signatureMetadata.signatoryNameAr,
        tamperProofHash: signatureMetadata.tamperProofHash,
        issuanceTimestamp: signatureMetadata.issuanceTimestamp,
        signingAlgorithm: signatureMetadata.signingAlgorithm,
      },
      snapshot: {
        studentNameAr: graduate.personalInformation.fullNameAr,
        studentNameEn: graduate.personalInformation.fullNameEn,
        nationalId: graduate.nationalId,
        facultyAr: graduate.academicInformation.faculty,
        departmentAr: graduate.academicInformation.department,
        branchAr: graduate.academicInformation.branch,
        graduationYear,
        graduationRound: graduate.academicInformation.graduationRound,
        gradeEquivalent: graduate.academicInformation.gradeEquivalent,
        cumulativeGpa: graduate.academicInformation.cumulativeGpa,
      },
      issuedBy: adminId as any,
      issuedByName: adminName,
      version: 1,
    });

    // Update Request
    certRequest.requestStatus = 'issued';
    certRequest.issuedCertificateId = certificate._id as any;
    await certRequest.save();

    // Notify Graduate
    await Notification.create({
      recipientId: graduate.userId,
      title: 'مبروك! تم إصدار شهادتك الرسمية',
      message: `تم إصدار شهادة (${certLabels.ar}) بالرقم التسلسلي المعتمد [${serialNumber}]. يمكنك الآن معاينتها وتحميلها بصيغة PDF.`,
      type: 'success',
      relatedEntity: { entityType: 'Certificate', entityId: certificate._id.toString() },
      link: `/certificates/${certificate._id}`,
    });

    await recordAuditLog({
      actorId: adminId,
      actorRole: 'admin',
      action: 'CERTIFICATE_ISSUED',
      entityType: 'Certificate',
      entityId: certificate._id.toString(),
      newState: { serialNumber, certificateType: certRequest.certificateType },
      notes: `Issued official certificate ${serialNumber} for student ${graduate.studentId}`,
    });

    return certificate;
  }

  async getMyIssuedCertificates(userId: string) {
    const graduate = await Graduate.findOne({ userId });
    if (!graduate) {
      throw new NotFoundError('سجل الخريج غير موجود');
    }
    return await Certificate.find({ graduateId: graduate._id }).sort({ issueDate: -1 });
  }

  async getCertificateById(certificateId: string, currentUser: any) {
    const cert = await Certificate.findById(certificateId).populate('graduateId');
    if (!cert) {
      throw new NotFoundError('الشهادة غير موجودة');
    }

    if (currentUser.role === 'student') {
      const grad = await Graduate.findOne({ userId: currentUser.userId });
      if (!grad || cert.graduateId._id.toString() !== grad._id.toString()) {
        throw new ForbiddenError('غير مصرح لك باستعراض شهادة خاصة بخريج آخر');
      }
    }

    return cert;
  }

  async listAllCertificates(query: { search?: string; status?: string; page?: number; limit?: number }) {
    const page = query.page || 1;
    const limit = query.limit || 15;
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (query.status) {
      filter.verificationStatus = query.status;
    }
    if (query.search) {
      const regex = new RegExp(query.search.trim(), 'i');
      filter.$or = [
        { serialNumber: regex },
        { studentId: regex },
        { 'snapshot.studentNameAr': regex },
        { 'snapshot.studentNameEn': regex },
      ];
    }

    const [certificates, total] = await Promise.all([
      Certificate.find(filter).populate('graduateId').sort({ issueDate: -1 }).skip(skip).limit(limit),
      Certificate.countDocuments(filter),
    ]);

    return {
      certificates,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async revokeCertificate(params: {
    certificateId: string;
    reason: string;
    adminId: string;
    adminName: string;
  }) {
    const { certificateId, reason, adminId, adminName } = params;
    const cert = await Certificate.findById(certificateId);
    if (!cert) {
      throw new NotFoundError('الشهادة غير موجودة');
    }

    const prevStatus = cert.verificationStatus;
    cert.verificationStatus = 'revoked';
    cert.revocationReason = reason;
    cert.revokedAt = new Date();
    cert.revokedBy = adminId as any;
    await cert.save();

    await recordAuditLog({
      actorId: adminId,
      actorRole: 'admin',
      action: 'CERTIFICATE_REVOKED',
      entityType: 'Certificate',
      entityId: cert._id.toString(),
      previousState: { status: prevStatus },
      newState: { status: 'revoked', reason },
      notes: `Revoked certificate ${cert.serialNumber} due to: ${reason}`,
    });

    return cert;
  }
}

