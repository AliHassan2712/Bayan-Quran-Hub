export enum AlertSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum AlertType {
  ATTENDANCE_DROP = 'ATTENDANCE_DROP',
  RECITATION_FAILURE = 'RECITATION_FAILURE',
  MISTAKE_SURGE = 'MISTAKE_SURGE',
  PLAN_TARGETS_MISSED = 'PLAN_TARGETS_MISSED',
  RETENTION_STAGNATION = 'RETENTION_STAGNATION',
}

export enum AlertStatus {
  OPEN = 'OPEN',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  DISMISSED = 'DISMISSED',
}

export const ALERT_SEVERITY_CONFIG: Record<
  AlertSeverity,
  {
    label: string;
    bg: string;
    text: string;
    border: string;
    badgeBg: string;
    iconColor: string;
  }
> = {
  [AlertSeverity.CRITICAL]: {
    label: 'حرج جداً',
    bg: 'bg-rose-50',
    text: 'text-rose-900',
    border: 'border-rose-300',
    badgeBg: 'bg-rose-600 text-white',
    iconColor: 'text-rose-600',
  },
  [AlertSeverity.HIGH]: {
    label: 'مرتفع الخطورة',
    bg: 'bg-orange-50',
    text: 'text-orange-900',
    border: 'border-orange-300',
    badgeBg: 'bg-orange-500 text-white',
    iconColor: 'text-orange-500',
  },
  [AlertSeverity.MEDIUM]: {
    label: 'متوسط',
    bg: 'bg-amber-50',
    text: 'text-amber-900',
    border: 'border-amber-300',
    badgeBg: 'bg-amber-500 text-white',
    iconColor: 'text-amber-500',
  },
  [AlertSeverity.LOW]: {
    label: 'منخفض / تنبيه',
    bg: 'bg-blue-50',
    text: 'text-blue-900',
    border: 'border-blue-300',
    badgeBg: 'bg-blue-600 text-white',
    iconColor: 'text-blue-600',
  },
};

export const ALERT_TYPE_LABELS: Record<AlertType, string> = {
  [AlertType.ATTENDANCE_DROP]: 'انقطاع وغياب متكرر',
  [AlertType.RECITATION_FAILURE]: 'تعثر وتراجع درجات التسميع',
  [AlertType.MISTAKE_SURGE]: 'تصاعد أخطاء الحفظ والتجويد',
  [AlertType.PLAN_TARGETS_MISSED]: 'تفويت أوراد الخطة الأسبوعية',
  [AlertType.RETENTION_STAGNATION]: 'جمود وانقطاع طويل عن التسميع',
};

export const ALERT_STATUS_CONFIG: Record<
  AlertStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  [AlertStatus.OPEN]: {
    label: 'جديد / يتطلب تدخلاً',
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200',
  },
  [AlertStatus.ACKNOWLEDGED]: {
    label: 'تم الاطلاع',
    bg: 'bg-blue-50',
    text: 'text-blue-800',
    border: 'border-blue-200',
  },
  [AlertStatus.IN_PROGRESS]: {
    label: 'قيد المتابعة والعلاج',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
  },
  [AlertStatus.RESOLVED]: {
    label: 'تم المعالجة بنجاح',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
  },
  [AlertStatus.DISMISSED]: {
    label: 'مستبعد / ملغي',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    border: 'border-slate-200',
  },
};

export interface PerformanceAlertItem {
  _id: string;
  id?: string;
  student: {
    _id?: string;
    id: string;
    user?: {
      id?: string;
      _id?: string;
      name: string;
      email?: string;
      phone?: string;
    };
    currentLevel?: string;
  };
  halaqah: {
    _id?: string;
    id: string;
    name: string;
    level?: string;
  };
  teacher?: {
    _id?: string;
    id: string;
    name: string;
    email?: string;
  };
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
  resolutionNotes?: string;
  resolvedBy?: {
    id: string;
    name: string;
  };
  resolvedAt?: string;
  acknowledgedBy?: {
    id: string;
    name: string;
  };
  acknowledgedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AlertStatsOverviewData {
  totalActive: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  resolvedCount: number;
}
