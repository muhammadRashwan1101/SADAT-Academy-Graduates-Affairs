import mongoose, { Document, Schema } from 'mongoose';

export interface IPaymentDocument extends Document {
  verificationRequestId?: mongoose.Types.ObjectId;
  companyId?: mongoose.Types.ObjectId;
  payerType: 'company' | 'public_visitor';
  payerEmail?: string;
  payerPhone?: string;
  certificateSerialNumber?: string;
  amount: number;
  currency: string;
  provider: string; // 'fawry' | 'mock' | 'online_gateway'
  providerReference: string;
  transactionId?: string;
  paymentMethod: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  confirmedAt?: Date;
  metadata?: any;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPaymentDocument>(
  {
    verificationRequestId: { type: Schema.Types.ObjectId, ref: 'VerificationRequest', index: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: false, index: true },
    payerType: {
      type: String,
      enum: ['company', 'public_visitor'],
      default: 'company',
      index: true,
    },
    payerEmail: { type: String, trim: true, lowercase: true },
    payerPhone: { type: String, trim: true },
    certificateSerialNumber: { type: String, uppercase: true, trim: true, index: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'EGP' },
    provider: { type: String, default: 'fawry' },
    providerReference: { type: String, required: true, unique: true, index: true },
    transactionId: { type: String, index: true },
    paymentMethod: { type: String, default: 'fawry_pay' },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    confirmedAt: { type: Date },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const Payment = mongoose.model<IPaymentDocument>('Payment', PaymentSchema);
