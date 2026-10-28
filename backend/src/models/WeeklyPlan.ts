import mongoose, { Schema } from 'mongoose';
import {
  IWeeklyPlan,
  PlanStatus,
  DayOfWeek,
  DailyTargetStatus,
  TargetPace,
} from '../types/weeklyPlan.js';

const QuranRangeSchema = new Schema(
  {
    surahNumber: { type: Number, required: true },
    surahName: { type: String, required: true, trim: true },
    fromAyah: { type: Number, required: true, min: 1 },
    toAyah: { type: Number, required: true, min: 1 },
    description: { type: String, trim: true },
  },
  { _id: false }
);

const DailyPlanTargetSchema = new Schema(
  {
    dayOfWeek: {
      type: String,
      enum: Object.values(DayOfWeek),
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    newMemorization: {
      type: QuranRangeSchema,
      default: undefined,
    },
    minorReview: {
      type: QuranRangeSchema,
      default: undefined,
    },
    majorReview: {
      type: QuranRangeSchema,
      default: undefined,
    },
    status: {
      type: String,
      enum: Object.values(DailyTargetStatus),
      default: DailyTargetStatus.PENDING,
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    verifiedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    recitationSession: {
      type: Schema.Types.ObjectId,
      ref: 'RecitationSession',
      default: null,
    },
    score: {
      type: Number,
      default: null,
    },
  },
  { _id: false }
);

const WeeklyPlanSchema = new Schema<IWeeklyPlan>(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'الطالب مطلوب لربط الخطة الأسبوعية'],
      index: true,
    },
    halaqah: {
      type: Schema.Types.ObjectId,
      ref: 'Halaqah',
      required: [true, 'الحلقة القرآنية مطلوبة'],
      index: true,
    },
    teacher: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'الشيخ المحفّظ مطلوب'],
      index: true,
    },
    weekStartDate: {
      type: Date,
      required: [true, 'تاريخ بداية الأسبوع مطلوب'],
      index: true,
    },
    weekEndDate: {
      type: Date,
      required: [true, 'تاريخ نهاية الأسبوع مطلوب'],
    },
    title: {
      type: String,
      trim: true,
      default: 'خطة الحفظ والمراجعة الأسبوعية',
    },
    targetPace: {
      type: String,
      enum: Object.values(TargetPace),
      default: TargetPace.ONE_PAGE,
      required: true,
    },
    dailyTargets: {
      type: [DailyPlanTargetSchema],
      default: [],
    },
    status: {
      type: String,
      enum: Object.values(PlanStatus),
      default: PlanStatus.ACTIVE,
      index: true,
      required: true,
    },
    overallCompletionRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    aiRecommendation: {
      learningVelocity: { type: String, enum: ['HIGH', 'STEADY', 'STRUGGLING'] },
      primaryFocus: { type: String, trim: true },
      recommendedPace: { type: String, enum: Object.values(TargetPace) },
      pedagogicalAdvice: { type: String, trim: true },
      parentAdvice: { type: String, trim: true },
      generatedByAI: { type: Boolean, default: false },
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound index with partial filter expression to guarantee uniqueness of ACTIVE plans per student per week
WeeklyPlanSchema.index(
  { student: 1, weekStartDate: 1 },
  {
    unique: true,
    partialFilterExpression: { status: PlanStatus.ACTIVE },
  }
);
WeeklyPlanSchema.index({ halaqah: 1, weekStartDate: 1, status: 1 });

// Automatically recalculate overall completion rate before saving
WeeklyPlanSchema.pre('save', function (next) {
  if (this.dailyTargets && this.dailyTargets.length > 0) {
    let completedWeight = 0;
    this.dailyTargets.forEach((target) => {
      if (target.status === DailyTargetStatus.COMPLETED) {
        completedWeight += 1;
      } else if (target.status === DailyTargetStatus.PARTIAL) {
        completedWeight += 0.5;
      }
    });
    this.overallCompletionRate = Math.round(
      (completedWeight / this.dailyTargets.length) * 100
    );

    // Auto mark as COMPLETED if all targets are completed
    const allCompleted = this.dailyTargets.every(
      (t) => t.status === DailyTargetStatus.COMPLETED
    );
    if (allCompleted && this.status === PlanStatus.ACTIVE) {
      this.status = PlanStatus.COMPLETED;
    }
  } else {
    this.overallCompletionRate = 0;
  }
  next();
});

export const WeeklyPlan = mongoose.model<IWeeklyPlan>(
  'WeeklyPlan',
  WeeklyPlanSchema
);
