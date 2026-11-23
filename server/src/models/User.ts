import mongoose, { Document, Schema } from 'mongoose';
import { UserRole, ClearanceDepartment } from '../../../shared/types';

export interface IUserDocument extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  department?: ClearanceDepartment;
  accountStatus: 'active' | 'suspended' | 'pending';
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUserDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      required: true,
      enum: ['student', 'admin', 'department_reviewer', 'company'],
      index: true,
    },
    department: {
      type: String,
      enum: ['student_affairs', 'finance', 'library', 'military_education'],
      required: function (this: IUserDocument) {
        return this.role === 'department_reviewer';
      },
    },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended', 'pending'],
      default: 'active',
      index: true,
    },
    lastLogin: { type: Date },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUserDocument>('User', UserSchema);

