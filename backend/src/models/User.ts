import mongoose, { Document, Schema, Model } from 'mongoose';
import bcrypt from 'bcryptjs';
import { UserRole } from '../types/auth.js';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  phone?: string;
  studentPin?: string;
  parent?: mongoose.Types.ObjectId;
  isActive: boolean;
  mustChangePassword: boolean;
  tokenVersion: number;
  resetPasswordOtp?: string;
  resetPasswordOtpExpires?: Date;
  resetPasswordOtpAttempts?: number;
  resetPasswordOtpLastSentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, 'الاسم مطلوب'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'البريد الإلكتروني مطلوب'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'كلمة المرور مطلوبة'],
      select: false,
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      required: [true, 'الدور مطلوب'],
      default: UserRole.STUDENT,
      index: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    phone: {
      type: String,
      trim: true,
    },
    studentPin: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      index: true,
    },
    parent: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    mustChangePassword: {
      type: Boolean,
      default: true,
    },
    resetPasswordOtp: {
      type: String,
      default: null,
    },
    resetPasswordOtpExpires: {
      type: Date,
      default: null,
    },
    resetPasswordOtpAttempts: {
      type: Number,
      default: 0,
    },
    resetPasswordOtpLastSentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Method to verify password
userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

// Static helper to hash passwords
userSchema.statics.hashPassword = async function (password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

export const User: Model<IUser> = mongoose.model<IUser>('User', userSchema);
