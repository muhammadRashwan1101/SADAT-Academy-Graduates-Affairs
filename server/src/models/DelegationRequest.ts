import mongoose, { Document, Schema } from 'mongoose';
import { DelegationStatus } from '../../../shared/types';

export interface IDelegationRequestDocument extends Document {
  graduateId: mongoose.Types.ObjectId;
  studentId: string;
  representativeName: string;
  representativeNationalId: string;
  representativePhone: string;
  relationship: string;
  powerOfAttorneyDocumentId?: mongoose.Types.ObjectId;
  reason: string;
  status: DelegationStatus;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedByName?: string;
  reviewedAt?: Date;
  reviewComments?: string;
  createdAt: Date;
  updatedAt: Date;
}

const DelegationRequestSchema = new Schema<IDelegationRequestDocument>(
  {
    graduateId: { type: Schema.Types.ObjectId, ref: 'Graduate', required: true, index: true },
    studentId: { type: String, required: true, index: true },
    representativeName: { type: String, required: true, trim: true },
    representativeNationalId: { type: String, required: true, trim: true },
    representativePhone: { type: String, required: true, trim: true },
    relationship: { type: String, required: true, trim: true },
    powerOfAttorneyDocumentId: { type: Schema.Types.ObjectId, ref: 'DocumentRecord' },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'under_review', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedByName: { type: String },
    reviewedAt: { type: Date },
    reviewComments: { type: String },
  },
  { timestamps: true }
);

export const DelegationRequest = mongoose.model<IDelegationRequestDocument>(
  'DelegationRequest',
  DelegationRequestSchema
);

