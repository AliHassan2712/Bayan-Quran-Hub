import { Document, Types } from 'mongoose';

export enum AlertSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum AlertType {
  ATTENDANCE_DROP = 'ATTENDANCE_DROP',       // Consecutive absences or low attendance rate
  RECITATION_FAILURE = 'RECITATION_FAILURE', // Low scores (<75%) or failing 2+ consecutive sessions
  MISTAKE_SURGE = 'MISTAKE_SURGE',           // Sudden surge in memorization/tajweed mistakes
  PLAN_TARGETS_MISSED = 'PLAN_TARGETS_MISSED', // Repeatedly missing daily targets in weekly plan
  RETENTION_STAGNATION = 'RETENTION_STAGNATION', // No recitations recorded for 14+ days
}

export enum AlertStatus {
  OPEN = 'OPEN',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  DISMISSED = 'DISMISSED',
}

export interface IPerformanceAlert extends Document {
  student: Types.ObjectId;
  halaqah: Types.ObjectId;
  teacher?: Types.ObjectId;
  severity: AlertSeverity;
  type: AlertType;
  title: string;
  description: string;
  triggerMetrics: {
    consecutiveAbsences?: number;
    attendanceRate?: number;
    recentAverageScore?: number;
    failedSessionsCount?: number;
    totalMistakesCount?: number;
    missedTargetsCount?: number;
    daysSinceLastRecitation?: number;
  };
  aiRecommendedAction: {
    remedialFocus: string;
    pedagogicalAction: string;
    parentNotificationAdvice?: string;
    suggestedPlanAdjustment?: string;
  };
  status: AlertStatus;
  severityWeight?: number;
  resolutionNotes?: string;
  resolvedBy?: Types.ObjectId;
  resolvedAt?: Date;
  acknowledgedBy?: Types.ObjectId;
  acknowledgedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
