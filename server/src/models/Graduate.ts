import mongoose, { Document, Schema } from 'mongoose';
import { IPersonalInfo, IAcademicInfo } from '../../../shared/types';

export interface IGraduateDocument extends Document {
  userId: mongoose.Types.ObjectId;
  studentId: string;
  nationalId: string;
  personalInformation: IPersonalInfo;
  academicInformation: IAcademicInfo;
  clearanceId?: mongoose.Types.ObjectId;
  verificationStatus: 'verified' | 'pending' | 'flagged';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const GraduateSchema = new Schema<IGraduateDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    studentId: { type: String, required: true, unique: true, index: true, uppercase: true, trim: true },
    nationalId: { type: String, required: true, unique: true, index: true, trim: true },
    personalInformation: {
      fullNameAr: { type: String, required: true, trim: true },
      fullNameEn: { type: String, required: true, trim: true },
      nationalId: { type: String, required: true, trim: true },
      birthDate: { type: String, required: true },
      nationality: { type: String, default: 'مصري' },
      gender: { type: String, enum: ['male', 'female'], required: true },
      phone: { type: String, required: true, trim: true },
      address: { type: String, required: true },
    },
    academicInformation: {
      faculty: { type: String, required: true, trim: true },
      department: { type: String, required: true, trim: true },
      branch: { type: String, required: true, trim: true },
      studySystem: { type: String, default: 'الساعات المعتمدة' },
      enrollmentYear: { type: Number, required: true },
      graduationYear: { type: Number, required: true, index: true },
      graduationRound: { type: String, enum: ['may', 'september', 'january'], default: 'may' },
      cumulativeGpa: { type: Number },
      gradeEquivalent: { type: String, required: true },
      totalCredits: { type: Number },
    },
    clearanceId: { type: Schema.Types.ObjectId, ref: 'Clearance' },
    verificationStatus: {
      type: String,
      enum: ['verified', 'pending', 'flagged'],
      default: 'verified',
    },
    notes: { type: String },
  },
  { timestamps: true }
);

export const Graduate = mongoose.model<IGraduateDocument>('Graduate', GraduateSchema);

