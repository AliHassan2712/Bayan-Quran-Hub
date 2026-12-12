import mongoose, { Document, Schema, Model } from 'mongoose';
import bcrypt from 'bcryptjs';
import { UserRole } from '../types/auth.js';

/**
 * واجهة وثيقة المستخدم في النظام (تشمل الإدارة، المحفظين، أولياء الأمور، المحاسبين، والطلاب)
 */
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
    // استبعاد تجزئة كلمة المرور من الاستعلامات الافتراضية لحماية البيانات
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
    // عداد نسخة الجلسة: يُرفع عند تغيير كلمة المرور أو الصلاحيات لإبطال الجلسات القديمة فوراً
    tokenVersion: {
      type: Number,
      default: 0,
    },
    phone: {
      type: String,
      trim: true,
    },
    // رمز الدخول السريع للطلاب (4 أرقام فريدة، مفهرس بشكل متفرق sparse للسماح بغيابه لغير الطلاب)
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
    // حقول رمز التحقق المؤقت (OTP) لإعادة تعيين كلمة المرور والحد من المحاولات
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

// دالة للتحقق من كلمة المرور
userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

// دالة مساعدة ثابتة لتشفير كلمات المرور
userSchema.statics.hashPassword = async function (password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

export const User: Model<IUser> = mongoose.model<IUser>('User', userSchema);
