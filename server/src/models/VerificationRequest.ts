import mongoose, { Document, Schema } from 'mongoose';
import { CompanyVerificationStatus, VerificationPaymentStatus, ICertificateVerificationResult } from '../../../shared/types';

export interface IVerificationRequestDocument extends Document {
  companyId: mongoose.Types.ObjectId;
  certificateSerialNumber: string;
  candidateName: string;
  purpose: string;
  referenceNumber: string;
  feeAmount: number;
  paymentStatus: VerificationPaymentStatus;
  paymentId?: mongoose.Types.ObjectId;
  contractNumber?: string;
  verificationStatus: CompanyVerificationStatus;
  resultSnapshot?: ICertificateVerificationResult;
  reviewedBy?: mongoose.Types.ObjectId;
  completedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const VerificationRequestSchema = new Schema<IVerificationRequestDocument>(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    certificateSerialNumber: { type: String, required: true, uppercase: true, trim: true, index: true },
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
      enum: ['pending_payment', 'in_review', 'verified', 'not_found', 'revoked', 'superseded'],
      default: 'pending_payment',
      index: true,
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
