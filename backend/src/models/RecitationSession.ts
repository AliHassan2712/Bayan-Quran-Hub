import mongoose, { Schema } from 'mongoose';
import {
  IRecitationSession,
  RecitationType,
  RecitationRating,
  MistakeType,
} from '../types/recitation.js';

// مخطط فرعي لتوثيق تفاصيل كل خطأ في الحفظ أو التجويد داخل الجلسة
const MistakeDetailSchema = new Schema(
  {
    surah: { type: String, trim: true },
    ayah: { type: Number, min: 1 },
    mistakeType: {
      type: String,
      enum: Object.values(MistakeType),
      required: true,
    },
    description: { type: String, trim: true },
  },
  { _id: false }
);

/**
 * مخطط جلسة التسميع القرآنية
 * يربط الطالب بالحلقة والمحفّظ والخطة الأسبوعية ويسجّل الدرجة وأخطاء الحفظ والتجويد.
 */
const RecitationSessionSchema = new Schema<IRecitationSession>(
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
    teacher: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'معرّف المحفّظ مطلوب'],
      index: true,
    },
    // ربط الجلسة بالخطة الأسبوعية واليوم المستهدف لتحديث نسبة الإنجاز تلقائياً
    weeklyPlan: {
      type: Schema.Types.ObjectId,
      ref: 'WeeklyPlan',
      required: false,
      index: true,
    },
    planTargetDay: {
      type: String,
      trim: true,
    },
    planTargetType: {
      type: String,
      trim: true,
    },
    sessionType: {
      type: String,
      enum: Object.values(RecitationType),
      default: RecitationType.NEW_MEMORIZATION,
      required: true,
      index: true,
    },
    fromSurah: {
      type: String,
      required: [true, 'سورة بداية التسميع مطلوبة'],
      trim: true,
    },
    fromAyah: {
      type: Number,
      required: [true, 'آية بداية التسميع مطلوبة'],
      min: [1, 'رقم الآية يجب أن يكون 1 على الأقل'],
    },
    toSurah: {
      type: String,
      required: [true, 'سورة نهاية التسميع مطلوبة'],
      trim: true,
    },
    toAyah: {
      type: Number,
      required: [true, 'آية نهاية التسميع مطلوبة'],
      min: [1, 'رقم الآية يجب أن يكون 1 على الأقل'],
    },
    memorizationMistakes: {
      type: Number,
      default: 0,
      min: [0, 'أخطاء الحفظ لا يمكن أن تكون سالبة'],
    },
    tajweedMistakes: {
      type: Number,
      default: 0,
      min: [0, 'أخطاء التجويد لا يمكن أن تكون سالبة'],
    },
    alertMistakes: {
      type: Number,
      default: 0,
      min: [0, 'تنبيهات التسميع لا يمكن أن تكون سالبة'],
    },
    mistakesDetails: [MistakeDetailSchema],
    score: {
      type: Number,
      required: true,
      min: [0, 'الدرجة لا يمكن أن تقل عن صفر'],
      max: [100, 'الدرجة لا يمكن أن تزيد عن 100'],
      default: 100,
    },
    rating: {
      type: String,
      enum: Object.values(RecitationRating),
      default: RecitationRating.EXCELLENT,
      required: true,
      index: true,
    },
    passed: {
      type: Boolean,
      default: true,
      required: true,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    sessionDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// فهارس مركّبة للاستعلامات عالية السرعة في لوحات التحكم والتقارير
RecitationSessionSchema.index({ student: 1, sessionDate: -1 });
RecitationSessionSchema.index({ halaqah: 1, sessionDate: -1 });
RecitationSessionSchema.index({ teacher: 1, sessionDate: -1 });

export const RecitationSession = mongoose.model<IRecitationSession>(
  'RecitationSession',
  RecitationSessionSchema
);
