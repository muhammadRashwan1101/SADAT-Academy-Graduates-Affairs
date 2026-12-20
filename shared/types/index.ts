// ============================================================================
// Sadat Academy — Graduates Affairs Digital Services Platform
// Shared Type Definitions
// ============================================================================

export type UserRole = 'student' | 'admin' | 'department_reviewer' | 'company';

export type ClearanceDepartment =
  | 'student_affairs'       // شؤون الطلاب والامتحانات
  | 'finance'               // الحسابات والخزينة
  | 'library'               // المكتبة المركزية والأبحاث
  | 'military_education';   // إدارة التربية العسكرية

export type ClearanceStageStatus =
  | 'pending'
  | 'in_review'
  | 'approved'
  | 'rejected'
  | 'action_required';

export type OverallClearanceStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'rejected';

export type CertificateType =
  | 'graduation_certificate_ar'
  | 'graduation_certificate_en'
  | 'detailed_transcript'
  | 'temporary_certificate'
  | 'wall_diploma';

export type CertificateRequestStatus =
  | 'submitted'
  | 'under_review'
  | 'action_required'
  | 'approved'
  | 'rejected'
  | 'issued';

export type CertificateVerificationStatus =
  | 'valid'
  | 'revoked'
  | 'superseded';

export type DocumentReviewStatus =
  | 'pending'
  | 'approved'
  | 'rejected';

export type DocumentType =
  | 'national_id'
  | 'clearance_receipt'
  | 'military_service'
  | 'personal_photo'
  | 'birth_certificate'
  | 'high_school_cert'
  | 'power_of_attorney'
  | 'correction_evidence'
  | 'other';

export type DelegationStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected';

export type CorrectionStatus =
  | 'pending'
  | 'under_review'
  | 'escalated'
  | 'approved'
  | 'rejected';

export type VerificationPaymentStatus =
  | 'pending'
  | 'completed'
  | 'waived'
  | 'failed'
  | 'contract_allowance';

export type InstitutionalContractStatus =
  | 'none'
  | 'pending_approval'
  | 'active'
  | 'suspended'
  | 'expired';

export interface ICompanyContract {
  contractNumber: string;
  status: InstitutionalContractStatus;
  planName?: string;
  startDate?: string | Date;
  endDate?: string | Date;
  totalAllowance: number;
  usedAllowance: number;
  discountedFeePerCheck?: number;
  requestedQuota?: number;
  notes?: string;
  approvedBy?: string;
  approvedAt?: string | Date;
  requestedAt?: string | Date;
}

export type VerificationType = 'digital_serial' | 'legacy_upload';

export type CompanyVerificationStatus =
  | 'pending_payment'
  | 'in_review'
  | 'verified'
  | 'rejected'
  | 'not_found'
  | 'revoked'
  | 'superseded';

export interface ILegacyCertificateData {
  graduateFullNameAr: string;
  graduateFullNameEn?: string;
  nationalId?: string;
  studentCode?: string;
  faculty: string;
  department: string;
  graduationYear: number;
  graduationRound?: string;
  gradeEquivalent: string;
  certificateType: string;
  paperCertificateNumber?: string;
  issueDateOnPaper?: string;
}

export interface IUploadedCertificateFile {
  originalFileName: string;
  filePath: string;
  fileUrl: string;
  mimeType: string;
  sizeBytes: number;
}

// Profile & Academic Data
export interface IPersonalInfo {
  fullNameAr: string;
  fullNameEn: string;
  nationalId: string;
  birthDate: string;
  nationality: string;
  gender: 'male' | 'female';
  phone: string;
  address: string;
}

export interface IAcademicInfo {
  faculty: string;         // e.g. كلية العلوم الإدارية
  department: string;      // e.g. إدارة الأعمال / نظم المعلومات الإدارية / المحاسبة
  branch: string;          // e.g. المقر الرئيسي بالمعادي / فرع بورسعيد / فرع الإسكندرية
  studySystem: string;     // e.g. الساعات المعتمدة / النظام الفصلي
  enrollmentYear: number;
  graduationYear: number;
  graduationRound: 'may' | 'september' | 'january'; // دور مايو / سبتمبر / يناير
  cumulativeGpa?: number;
  gradeEquivalent: string; // ممتاز مع مرتبة الشرف / جيد جداً / جيد
  totalCredits?: number;
}

export interface IClearanceStage {
  department: ClearanceDepartment;
  departmentNameAr: string;
  departmentNameEn: string;
  status: ClearanceStageStatus;
  reviewedBy?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  comments?: string;
  auditTrail: Array<{
    status: ClearanceStageStatus;
    changedBy: string;
    changedByName: string;
    changedAt: string;
    comments?: string;
  }>;
}

export interface ICertificateVerificationResult {
  serialNumber: string;
  status: CertificateVerificationStatus;
  certificateType: CertificateType;
  certificateTitleAr: string;
  certificateTitleEn: string;
  studentNameAr: string;
  studentNameEn: string;
  studentId: string;
  facultyAr: string;
  facultyEn: string;
  specializationAr: string;
  specializationEn: string;
  graduationYear: number;
  graduationRound: string;
  gradeEquivalentAr: string;
  gradeEquivalentEn: string;
  issueDate: string;
  issuingAuthority: string;
  verificationUrl: string;
  isAuthentic: boolean;
  notes?: string;
}

