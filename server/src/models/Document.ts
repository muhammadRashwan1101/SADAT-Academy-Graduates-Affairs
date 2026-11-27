import mongoose, { Document as MongooseDoc, Schema } from 'mongoose';
import { DocumentReviewStatus, DocumentType } from '../../../shared/types';

export interface IDocumentRecord extends MongooseDoc {
  ownerId: mongoose.Types.ObjectId;
  ownerType: 'graduate' | 'company' | 'admin';
  documentType: DocumentType;
  title: string;
  uploadReason?: string;
  originalFileName: string;
  filePath: string;
  fileUrl: string;
  mimeType: string;
  sizeBytes: number;
  reviewStatus: DocumentReviewStatus;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedByName?: string;
  reviewedAt?: Date;
  reviewComment?: string;
  createdAt: Date;
  updatedAt: Date;
}

const DocumentSchema = new Schema<IDocumentRecord>(
  {
    ownerId: { type: Schema.Types.ObjectId, required: true, index: true },
    ownerType: { type: String, enum: ['graduate', 'company', 'admin'], default: 'graduate', index: true },
    documentType: {
      type: String,
      required: true,
      enum: [
        'national_id',
        'clearance_receipt',
        'military_service',
        'personal_photo',
        'birth_certificate',
        'high_school_cert',
        'power_of_attorney',
        'correction_evidence',
        'other',
      ],
      index: true,
    },
    title: { type: String, required: true, trim: true },
    uploadReason: { type: String, trim: true },
    originalFileName: { type: String, required: true },
    filePath: { type: String, required: true },
    fileUrl: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    reviewStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedByName: { type: String },
    reviewedAt: { type: Date },
    reviewComment: { type: String },
  },
  { timestamps: true }
);

export const DocumentRecord = mongoose.model<IDocumentRecord>('DocumentRecord', DocumentSchema);

