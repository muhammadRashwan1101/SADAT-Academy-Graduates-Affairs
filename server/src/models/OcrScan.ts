import mongoose, { Document as MongooseDoc, Schema } from 'mongoose';

export type OcrDocType =
  | 'english_certificate'
  | 'arabic_certificate'
  | 'arabic_transcript'
  | 'english_transcript';

export type OcrReviewStatus =
  | 'extracted'
  | 'needs_review'
  | 'student_corrected'
  | 'confirmed';

export interface IOcrScan extends MongooseDoc {
  userId: mongoose.Types.ObjectId;
  docType: OcrDocType;
  originalFilename: string;
  storedPath: string;
  mimeType: string;
  fileSize: number;
  extractionSource: string;
  rawExtracted: Record<string, unknown>;
  correctedData: Record<string, unknown>;
  issues: string[];
  reviewStatus: OcrReviewStatus;
  verifiedByInstitution: boolean;
  rawText: string;
  createdAt: Date;
  updatedAt: Date;
}

const OcrScanSchema = new Schema<IOcrScan>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    docType: {
      type: String,
      required: true,
      enum: ['english_certificate', 'arabic_certificate', 'arabic_transcript', 'english_transcript'],
    },
    originalFilename: { type: String, required: true },
    storedPath: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    extractionSource: { type: String, default: 'ocr' },
    rawExtracted: { type: Schema.Types.Mixed, default: {} },
    correctedData: { type: Schema.Types.Mixed, default: {} },
    issues: { type: [String], default: [] },
    reviewStatus: {
      type: String,
      enum: ['extracted', 'needs_review', 'student_corrected', 'confirmed'],
      default: 'extracted',
    },
    verifiedByInstitution: { type: Boolean, default: false },
    rawText: { type: String, default: '' },
  },
  { timestamps: true }
);

export const OcrScan = mongoose.model<IOcrScan>('OcrScan', OcrScanSchema);
