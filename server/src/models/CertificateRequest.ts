import mongoose, { Document, Schema } from 'mongoose';
import { CertificateRequestStatus, CertificateType } from '../../../shared/types';

export interface ICertificateRequestDocument extends Document {
  graduateId: mongoose.Types.ObjectId;
  studentId: string;
  requestReference: string;
  certificateType: CertificateType;
  numberOfCopies: number;
  deliveryMethod: 'digital' | 'in_person' | 'delegated';
  purpose?: string;
  submittedDocumentIds: mongoose.Types.ObjectId[];
  requestStatus: CertificateRequestStatus;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedByName?: string;
  reviewedAt?: Date;
  reviewComments?: string;
  issuedCertificateId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CertificateRequestSchema = new Schema<ICertificateRequestDocument>(
  {
    graduateId: { type: Schema.Types.ObjectId, ref: 'Graduate', required: true, index: true },
    studentId: { type: String, required: true, index: true },
    requestReference: { type: String, required: true, unique: true, index: true },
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
    numberOfCopies: { type: Number, default: 1, min: 1, max: 10 },
    deliveryMethod: { type: String, enum: ['digital', 'in_person', 'delegated'], default: 'digital' },
    purpose: { type: String },
    submittedDocumentIds: [{ type: Schema.Types.ObjectId, ref: 'DocumentRecord' }],
    requestStatus: {
      type: String,
      enum: ['submitted', 'under_review', 'action_required', 'approved', 'rejected', 'issued'],
      default: 'submitted',
      index: true,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedByName: { type: String },
    reviewedAt: { type: Date },
    reviewComments: { type: String },
    issuedCertificateId: { type: Schema.Types.ObjectId, ref: 'Certificate' },
  },
  { timestamps: true }
);

export const CertificateRequest = mongoose.model<ICertificateRequestDocument>(
  'CertificateRequest',
  CertificateRequestSchema
);

