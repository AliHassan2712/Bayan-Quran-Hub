import mongoose, { Schema } from 'mongoose';
import {
  IHalaqah,
  HalaqahLevel,
  HalaqahStatus,
  HalaqahGender,
  ScheduleDay,
} from '../types/halaqah.js';

const halaqahScheduleSchema = new Schema(
  {
    days: {
      type: [String],
      enum: Object.values(ScheduleDay),
      default: [ScheduleDay.SUNDAY, ScheduleDay.TUESDAY, ScheduleDay.THURSDAY],
    },
    startTime: {
      type: String,
      required: [true, 'وقت بداية الحلقة مطلوب'],
      trim: true,
      default: '16:00',
    },
    endTime: {
      type: String,
      required: [true, 'وقت نهاية الحلقة مطلوب'],
      trim: true,
      default: '18:00',
    },
    room: {
      type: String,
      required: [true, 'قاعة أو مكان انعقاد الحلقة مطلوب'],
      trim: true,
      default: 'المسجد الرئيسي',
    },
  },
  { _id: false }
);

const halaqahSchema = new Schema<IHalaqah>(
  {
    name: {
      type: String,
      required: [true, 'اسم الحلقة القرآنية مطلوب'],
      trim: true,
      index: true,
    },
    teacher: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'الشيخ المحفّظ المعين للحلقة مطلوب'],
      index: true,
    },
    supervisor: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    level: {
      type: String,
      enum: Object.values(HalaqahLevel),
      default: HalaqahLevel.COMPREHENSIVE,
      index: true,
    },
    gender: {
      type: String,
      enum: Object.values(HalaqahGender),
      default: HalaqahGender.MALE,
    },
    capacity: {
      type: Number,
      required: [true, 'الطاقة الاستيعابية للحلقة مطلوبة'],
      min: [1, 'الطاقة الاستيعابية يجب ألا تقل عن طالب واحد'],
      default: 15,
    },
    currentEnrolledCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    schedule: {
      type: halaqahScheduleSchema,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(HalaqahStatus),
      default: HalaqahStatus.ACTIVE,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual index for quick search
halaqahSchema.index({ name: 'text', description: 'text' });

export const Halaqah = mongoose.model<IHalaqah>('Halaqah', halaqahSchema);
