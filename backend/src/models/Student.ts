import mongoose, { Schema } from 'mongoose';
import {
  IStudent,
  StudentQuranLevel,
  EnrollmentStatus,
  StudentGender,
} from '../types/student.js';

const studentProgressSchema = new Schema(
  {
    surah: {
      type: String,
      default: 'سورة الفاتحة',
      trim: true,
    },
    ayah: {
      type: Number,
      default: 1,
      min: 1,
    },
    juz: {
      type: Number,
      default: 1,
      min: 1,
      max: 30,
    },
  },
  { _id: false }
);

const previousHalaqahSchema = new Schema(
  {
    halaqah: {
      type: Schema.Types.ObjectId,
      ref: 'Halaqah',
      required: true,
    },
    joinedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    leftAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    reason: {
      type: String,
      trim: true,
      default: 'نقل إلى حلقة أخرى',
    },
  },
  { _id: false }
);

const studentSchema = new Schema<IStudent>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'حساب الطالب مطلوب'],
      unique: true,
      index: true,
    },
    parent: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    currentHalaqah: {
      type: Schema.Types.ObjectId,
      ref: 'Halaqah',
      required: [true, 'الحلقة القرآنية الحالية مطلوبة'],
      index: true,
    },
    gender: {
      type: String,
      enum: Object.values(StudentGender),
      default: StudentGender.MALE,
    },
    birthDate: {
      type: Date,
    },
    currentLevel: {
      type: String,
      enum: Object.values(StudentQuranLevel),
      default: StudentQuranLevel.TALQEEN_BEGINNER,
      index: true,
    },
    memorizedJuzCount: {
      type: Number,
      default: 0,
      min: [0, 'عدد الأجزاء لا يمكن أن يقل عن 0'],
      max: [30, 'عدد الأجزاء لا يمكن أن يتجاوز 30 جزءاً'],
    },
    currentProgress: {
      type: studentProgressSchema,
      default: () => ({
        surah: 'سورة الفاتحة',
        ayah: 1,
        juz: 1,
      }),
    },
    enrollmentStatus: {
      type: String,
      enum: Object.values(EnrollmentStatus),
      default: EnrollmentStatus.ACTIVE,
      index: true,
    },
    enrollmentDate: {
      type: Date,
      default: Date.now,
    },
    emergencyPhone: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    previousHalaqat: {
      type: [previousHalaqahSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound index for querying active students per halaqah
studentSchema.index({ currentHalaqah: 1, enrollmentStatus: 1 });

export const Student = mongoose.model<IStudent>('Student', studentSchema);
