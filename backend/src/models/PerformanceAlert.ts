import mongoose, { Schema } from 'mongoose';
import {
  IPerformanceAlert,
  AlertSeverity,
  AlertType,
  AlertStatus,
} from '../types/alert.js';

/**
 * مخطط تنبيهات الأداء والإنذار المبكر
 * يوثّق مؤشرات التعثر، التوصية العلاجية المولدة بالذكاء الاصطناعي، ومسار المعالجة والإغلاق.
 */
const PerformanceAlertSchema = new Schema<IPerformanceAlert>(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'الطالب المستهدف مطلوب'],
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
      index: true,
    },
    severity: {
      type: String,
      enum: Object.values(AlertSeverity),
      default: AlertSeverity.MEDIUM,
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: Object.values(AlertType),
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    // المقاييس الرقمية التي أدت لإطلاق الإنذار تلقائياً
    triggerMetrics: {
      consecutiveAbsences: { type: Number, default: 0 },
      attendanceRate: { type: Number, default: 100 },
      recentAverageScore: { type: Number, default: 100 },
      failedSessionsCount: { type: Number, default: 0 },
      totalMistakesCount: { type: Number, default: 0 },
      missedTargetsCount: { type: Number, default: 0 },
      daysSinceLastRecitation: { type: Number, default: 0 },
    },
    // خطة التدخل العلاجي المقترحة من محرك الذكاء الاصطناعي
    aiRecommendedAction: {
      remedialFocus: { type: String, trim: true, default: '' },
      pedagogicalAction: { type: String, trim: true, default: '' },
      parentNotificationAdvice: { type: String, trim: true, default: '' },
      suggestedPlanAdjustment: { type: String, trim: true, default: '' },
    },
    status: {
      type: String,
      enum: Object.values(AlertStatus),
      default: AlertStatus.OPEN,
      required: true,
      index: true,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      default: '',
    },
    resolvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    acknowledgedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
    // وزن رقمي لفرز الحالات الحرجة أولاً في الاستعلامات (1 = حرج، 4 = منخفض)
    severityWeight: {
      type: Number,
      default: 3,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

const SEVERITY_WEIGHT_MAP: Record<AlertSeverity, number> = {
  [AlertSeverity.CRITICAL]: 1,
  [AlertSeverity.HIGH]: 2,
  [AlertSeverity.MEDIUM]: 3,
  [AlertSeverity.LOW]: 4,
};

// حساب وزن الخطورة تلقائياً قبل الحفظ لترتيب التنبيهات بدقة
PerformanceAlertSchema.pre('save', function (next) {
  if (this.severity) {
    this.severityWeight = SEVERITY_WEIGHT_MAP[this.severity] || 3;
  }
  next();
});

// فهرس فريد جزئي مركّب لمنع تكرار التنبيهات النشطة من نفس النوع لطالب واحد بشكل صارم
PerformanceAlertSchema.index(
  { student: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED, AlertStatus.IN_PROGRESS] },
    },
  }
);
PerformanceAlertSchema.index({ halaqah: 1, status: 1, severity: 1 });
PerformanceAlertSchema.index({ severityWeight: 1, createdAt: -1 });

export const PerformanceAlert = mongoose.model<IPerformanceAlert>(
  'PerformanceAlert',
  PerformanceAlertSchema
);
