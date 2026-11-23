import mongoose, { Document, Schema } from 'mongoose';
import { CertificateType, CertificateVerificationStatus } from '../../../shared/types';

export interface ICertificateDocument extends Document {
  graduateId: mongoose.Types.ObjectId;
  studentId: string;
  certificateRequestId: mongoose.Types.ObjectId;
  serialNumber: string;
  certificateType: CertificateType;
  certificateTitleAr: string;
  certificateTitleEn: string;
  issueDate: Date;
  pdfPath: string;
  pdfUrl: string;
  qrCodeDataUrl: string;
  verificationUrl: string;
  verificationStatus: CertificateVerificationStatus;
  signingMethod: string;
  signingMetadata: {
    signatoryTitleAr: string;
    signatoryNameAr: string;
    tamperProofHash: string;
    issuanceTimestamp: Date;
    signingAlgorithm: string;
  };
  snapshot: {
    studentNameAr: string;
    studentNameEn: string;
    nationalId: string;
    facultyAr: string;
    departmentAr: string;
    branchAr: string;
    graduationYear: number;
    graduationRound: string;
    gradeEquivalent: string;
    cumulativeGpa?: number;
  };
  issuedBy: mongoose.Types.ObjectId;
  issuedByName: string;
  revocationReason?: string;
  revokedAt?: Date;
  revokedBy?: mongoose.Types.ObjectId;
  supersededBySerialNumber?: string;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const CertificateSchema = new Schema<ICertificateDocument>(
  {
    graduateId: { type: Schema.Types.ObjectId, ref: 'Graduate', required: true, index: true },
    studentId: { type: String, required: true, index: true },
    certificateRequestId: { type: Schema.Types.ObjectId, ref: 'CertificateRequest', required: true },
    serialNumber: { type: String, required: true, unique: true, index: true },
    certificateType: {
      type: String,
      required: true,
      enum: [
        'graduation_certificate_ar',
        'graduation_certificate_en',
        'detailed_transcript',
        'temporary_certificate',
        'wall_diploma',
      ],
      index: true,
    },
    certificateTitleAr: { type: String, required: true },
    certificateTitleEn: { type: String, required: true },
    issueDate: { type: Date, default: Date.now, index: true },
    pdfPath: { type: String, required: true },
    pdfUrl: { type: String, required: true },
    qrCodeDataUrl: { type: String, required: true },
    verificationUrl: { type: String, required: true },
    verificationStatus: {
      type: String,
      enum: ['valid', 'revoked', 'superseded'],
      default: 'valid',
      index: true,
    },
    signingMethod: { type: String, default: 'institutional_visual_hash' },
    signingMetadata: {
      signatoryTitleAr: { type: String },
      signatoryNameAr: { type: String },
      tamperProofHash: { type: String, required: true },
      issuanceTimestamp: { type: Date, default: Date.now },
      signingAlgorithm: { type: String, default: 'SHA256-DIGEST-SEAL-V1' },
    },
    snapshot: {
      studentNameAr: { type: String, required: true },
      studentNameEn: { type: String, required: true },
      nationalId: { type: String, required: true },
      facultyAr: { type: String, required: true },
      departmentAr: { type: String, required: true },
      branchAr: { type: String, required: true },
      graduationYear: { type: Number, required: true },
      graduationRound: { type: String, required: true },
      gradeEquivalent: { type: String, required: true },
      cumulativeGpa: { type: Number },
    },
    issuedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    issuedByName: { type: String, required: true },
    revocationReason: { type: String },
    revokedAt: { type: Date },
    revokedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    supersededBySerialNumber: { type: String },
    version: { type: Number, default: 1 },
  },
  { timestamps: true }
);

export const Certificate = mongoose.model<ICertificateDocument>('Certificate', CertificateSchema);

