import mongoose, { Schema } from 'mongoose';
import { IAttendanceRecord, AttendanceStatus } from '../types/attendance.js';

const AttendanceRecordSchema = new Schema<IAttendanceRecord>(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'معرّف الطالب مطلوب'],
      index: true,
    },
    halaqah: {
      type: Schema.Types.ObjectId,
      ref: 'Halaqah',
      required: [true, 'معرّف الحلقة القرآنية مطلوب'],
      index: true,
    },
    date: {
      type: Date,
      required: [true, 'تاريخ جلسة الحضور مطلوب'],
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(AttendanceStatus),
      default: AttendanceStatus.PRESENT,
      required: [true, 'حالة الحضور مطلوبة'],
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    recordedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'معرّف مسجل الحضور مطلوب'],
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound Unique Index: One attendance status per student per halaqah per date
AttendanceRecordSchema.index(
  { student: 1, halaqah: 1, date: 1 },
  { unique: true }
);

// Performance Indexes
AttendanceRecordSchema.index({ halaqah: 1, date: 1 });
AttendanceRecordSchema.index({ student: 1, date: -1 });

export const AttendanceRecord = mongoose.model<IAttendanceRecord>(
  'AttendanceRecord',
  AttendanceRecordSchema
);
