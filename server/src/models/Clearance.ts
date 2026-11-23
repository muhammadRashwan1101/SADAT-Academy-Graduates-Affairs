import mongoose, { Document, Schema } from 'mongoose';
import { IClearanceStage, OverallClearanceStatus } from '../../../shared/types';

export interface IClearanceDocument extends Document {
  graduateId: mongoose.Types.ObjectId;
  studentId: string;
  overallStatus: OverallClearanceStatus;
  stages: IClearanceStage[];
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ClearanceSchema = new Schema<IClearanceDocument>(
  {
    graduateId: { type: Schema.Types.ObjectId, ref: 'Graduate', required: true, unique: true, index: true },
    studentId: { type: String, required: true, index: true },
    overallStatus: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'rejected'],
      default: 'pending',
      index: true,
    },
    stages: [
      {
        department: {
          type: String,
          required: true,
          enum: ['student_affairs', 'finance', 'library', 'military_education'],
        },
        departmentNameAr: { type: String, required: true },
        departmentNameEn: { type: String, required: true },
        status: {
          type: String,
          required: true,
          enum: ['pending', 'in_review', 'approved', 'rejected', 'action_required'],
          default: 'pending',
        },
        reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        reviewedByName: { type: String },
        reviewedAt: { type: Date },
        comments: { type: String },
        auditTrail: [
          {
            status: { type: String, required: true },
            changedBy: { type: String, required: true },
            changedByName: { type: String, required: true },
            changedAt: { type: Date, default: Date.now },
            comments: { type: String },
          },
        ],
      },
    ],
    completedAt: { type: Date },
  },
  { timestamps: true }
);

export const Clearance = mongoose.model<IClearanceDocument>('Clearance', ClearanceSchema);

