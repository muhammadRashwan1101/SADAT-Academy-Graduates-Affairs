import mongoose, { Document, Schema } from 'mongoose';
import { ICompanyContract } from '../../../shared/types';

export interface ICompanyDocument extends Document {
  userId: mongoose.Types.ObjectId;
  companyName: string;
  registrationNumber: string;
  authorizedPerson: string;
  contactEmail: string;
  contactPhone: string;
  industry?: string;
  accountStatus: 'active' | 'suspended' | 'pending';
  contract?: ICompanyContract;
  createdAt: Date;
  updatedAt: Date;
}

const CompanyContractSchema = new Schema(
  {
    contractNumber: { type: String, trim: true },
    status: {
      type: String,
      enum: ['none', 'pending_approval', 'active', 'suspended', 'expired'],
      default: 'none',
      index: true,
    },
    planName: { type: String },
    startDate: { type: Date },
    endDate: { type: Date },
    totalAllowance: { type: Number, default: 0 },
    usedAllowance: { type: Number, default: 0 },
    discountedFeePerCheck: { type: Number, default: 0 },
    requestedQuota: { type: Number },
    notes: { type: String },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    requestedAt: { type: Date },
  },
  { _id: false }
);

const CompanySchema = new Schema<ICompanyDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    companyName: { type: String, required: true, trim: true },
    registrationNumber: { type: String, required: true, unique: true, trim: true, index: true },
    authorizedPerson: { type: String, required: true, trim: true },
    contactEmail: { type: String, required: true, lowercase: true, trim: true },
    contactPhone: { type: String, required: true, trim: true },
    industry: { type: String, trim: true },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended', 'pending'],
      default: 'active',
    },
    contract: { type: CompanyContractSchema, default: () => ({ status: 'none', totalAllowance: 0, usedAllowance: 0 }) },
  },
  { timestamps: true }
);

export const Company = mongoose.model<ICompanyDocument>('Company', CompanySchema);
