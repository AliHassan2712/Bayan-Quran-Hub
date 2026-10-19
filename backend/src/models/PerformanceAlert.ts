import mongoose, { Schema } from 'mongoose';
import {
  IPerformanceAlert,
  AlertSeverity,
  AlertType,
  AlertStatus,
} from '../types/alert.js';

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
    triggerMetrics: {
      consecutiveAbsences: { type: Number, default: 0 },
      attendanceRate: { type: Number, default: 100 },
      recentAverageScore: { type: Number, default: 100 },
      failedSessionsCount: { type: Number, default: 0 },
      totalMistakesCount: { type: Number, default: 0 },
      missedTargetsCount: { type: Number, default: 0 },
      daysSinceLastRecitation: { type: Number, default: 0 },
    },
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
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound indexes for rapid notification retrieval and deduplication
PerformanceAlertSchema.index({ student: 1, type: 1, status: 1 });
PerformanceAlertSchema.index({ halaqah: 1, status: 1, severity: 1 });
PerformanceAlertSchema.index({ createdAt: -1 });

export const PerformanceAlert = mongoose.model<IPerformanceAlert>(
  'PerformanceAlert',
  PerformanceAlertSchema
);
