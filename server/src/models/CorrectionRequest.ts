import mongoose, { Document, Schema } from 'mongoose';
import { CorrectionStatus } from '../../../shared/types';

export interface ICorrectionRequestDocument extends Document {
  graduateId: mongoose.Types.ObjectId;
  studentId: string;
  fieldToCorrect: string;
  fieldLabel: string;
  existingValue: string;
  requestedValue: string;
  reason: string;
  evidenceDocumentId?: mongoose.Types.ObjectId;
  status: CorrectionStatus;
  assignedAuthority: string;
  decisionNotes?: string;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedByName?: string;
  reviewedAt?: Date;
  appliedAt?: Date;
  appliedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CorrectionRequestSchema = new Schema<ICorrectionRequestDocument>(
  {
    graduateId: { type: Schema.Types.ObjectId, ref: 'Graduate', required: true, index: true },
    studentId: { type: String, required: true, index: true },
    fieldToCorrect: { type: String, required: true },
    fieldLabel: { type: String, required: true },
    existingValue: { type: String, required: true },
    requestedValue: { type: String, required: true },
    reason: { type: String, required: true },
    evidenceDocumentId: { type: Schema.Types.ObjectId, ref: 'DocumentRecord' },
    status: {
      type: String,
      enum: ['pending', 'under_review', 'escalated', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    assignedAuthority: {
      type: String,
      default: 'الإدارة العامة لشؤون الخريجين والشهادات',
    },
    decisionNotes: { type: String },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedByName: { type: String },
    reviewedAt: { type: Date },
    appliedAt: { type: Date },
    appliedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const CorrectionRequest = mongoose.model<ICorrectionRequestDocument>(
  'CorrectionRequest',
  CorrectionRequestSchema
);

