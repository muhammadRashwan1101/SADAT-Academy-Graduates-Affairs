import mongoose, { Document, Schema } from 'mongoose';

export interface ICompanyDocument extends Document {
  userId: mongoose.Types.ObjectId;
  companyName: string;
  registrationNumber: string;
  authorizedPerson: string;
  contactEmail: string;
  contactPhone: string;
  industry?: string;
  accountStatus: 'active' | 'suspended' | 'pending';
  createdAt: Date;
  updatedAt: Date;
}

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
  },
  { timestamps: true }
);

export const Company = mongoose.model<ICompanyDocument>('Company', CompanySchema);
