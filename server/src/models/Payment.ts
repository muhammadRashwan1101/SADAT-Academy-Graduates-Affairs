import mongoose, { Document, Schema } from 'mongoose';

export interface IPaymentDocument extends Document {
  verificationRequestId?: mongoose.Types.ObjectId;
  companyId: mongoose.Types.ObjectId;
  amount: number;
  currency: string;
  providerReference: string;
  transactionId?: string;
  paymentMethod: string;
  status: 'pending' | 'completed' | 'failed';
  confirmedAt?: Date;
  metadata?: any;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPaymentDocument>(
  {
    verificationRequestId: { type: Schema.Types.ObjectId, ref: 'VerificationRequest', index: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'EGP' },
    providerReference: { type: String, required: true, unique: true, index: true },
    transactionId: { type: String, index: true },
    paymentMethod: { type: String, default: 'online_gateway' },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
      index: true,
    },
    confirmedAt: { type: Date },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const Payment = mongoose.model<IPaymentDocument>('Payment', PaymentSchema);
