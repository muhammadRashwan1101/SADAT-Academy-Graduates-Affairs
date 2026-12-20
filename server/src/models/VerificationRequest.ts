import mongoose, { Document, Schema } from 'mongoose';
import {
  CompanyVerificationStatus,
  VerificationPaymentStatus,
  VerificationType,
  ICertificateVerificationResult,
  ILegacyCertificateData,
  IUploadedCertificateFile,
} from '../../../shared/types';

export interface IVerificationRequestDocument extends Document {
  companyId?: mongoose.Types.ObjectId;
  verificationType: VerificationType;
  requesterType: 'company' | 'public_visitor';
  requesterInfo?: {
    requesterName?: string;
    organizationName?: string;
    requesterEmail?: string;
    requesterPhone?: string;
  };
  certificateSerialNumber: string;
  candidateName: string;
  purpose: string;
  referenceNumber: string;
  feeAmount: number;
  paymentStatus: VerificationPaymentStatus;
  paymentId?: mongoose.Types.ObjectId;
  contractNumber?: string;
  verificationStatus: CompanyVerificationStatus;
  legacyCertificateData?: ILegacyCertificateData;
  uploadedCertificate?: IUploadedCertificateFile;
  adminReview?: {
    decision?: 'approved' | 'rejected';
    reviewedBy?: mongoose.Types.ObjectId;
    reviewedByName?: string;
    reviewedAt?: Date;
    reviewComments?: string;
  };
  resultSnapshot?: ICertificateVerificationResult;
  reviewedBy?: mongoose.Types.ObjectId;
  completedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const VerificationRequestSchema = new Schema<IVerificationRequestDocument>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: false, index: true },
    verificationType: {
      type: String,
      enum: ['digital_serial', 'legacy_upload'],
      default: 'digital_serial',
      index: true,
    },
    requesterType: {
      type: String,
      enum: ['company', 'public_visitor'],
      default: 'company',
      index: true,
    },
    requesterInfo: {
      requesterName: { type: String, trim: true },
      organizationName: { type: String, trim: true },
      requesterEmail: { type: String, trim: true, lowercase: true },
      requesterPhone: { type: String, trim: true },
    },
    certificateSerialNumber: {
      type: String,
      required: false,
      default: 'LEGACY-PAPER',
      uppercase: true,
      trim: true,
      index: true,
    },
    candidateName: { type: String, required: true, trim: true },
    purpose: { type: String, required: true, trim: true },
    referenceNumber: { type: String, required: true, unique: true, index: true },
    feeAmount: { type: Number, required: true, default: 350 },
    paymentStatus: {
      type: String,
      enum: ['pending', 'completed', 'waived', 'failed', 'contract_allowance'],
      default: 'pending',
      index: true,
    },
    paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
    contractNumber: { type: String, trim: true },
    verificationStatus: {
      type: String,
      enum: ['pending_payment', 'in_review', 'verified', 'rejected', 'not_found', 'revoked', 'superseded'],
      default: 'pending_payment',
      index: true,
    },
    legacyCertificateData: { type: Schema.Types.Mixed },
    uploadedCertificate: { type: Schema.Types.Mixed },
    adminReview: {
      decision: { type: String, enum: ['approved', 'rejected'] },
      reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      reviewedByName: { type: String, trim: true },
      reviewedAt: { type: Date },
      reviewComments: { type: String, trim: true },
    },
    resultSnapshot: { type: Schema.Types.Mixed },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    completedAt: { type: Date },
    notes: { type: String },
  },
  { timestamps: true }
);

export const VerificationRequest = mongoose.model<IVerificationRequestDocument>(
  'VerificationRequest',
  VerificationRequestSchema
);
