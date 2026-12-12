import { PaginationMeta } from '@/shared';

// حالات الخطة الأسبوعية
export enum PlanStatus {
  DRAFT = 'DRAFT',           // مسودة
  ACTIVE = 'ACTIVE',         // جارية ومعتمدة
  COMPLETED = 'COMPLETED',   // مكتملة
  CANCELLED = 'CANCELLED',   // ملغاة / مستبدلة
}

// أيام الأسبوع الدراسية
export enum DayOfWeek {
  SUNDAY = 'SUNDAY',         // الأحد
  MONDAY = 'MONDAY',         // الإثنين
  TUESDAY = 'TUESDAY',       // الثلاثاء
  WEDNESDAY = 'WEDNESDAY',   // الأربعاء
  THURSDAY = 'THURSDAY',     // الخميس
  FRIDAY = 'FRIDAY',         // الجمعة
  SATURDAY = 'SATURDAY',     // السبت
}

// حالة إنجاز الورد اليومي
export enum DailyTargetStatus {
  PENDING = 'PENDING',       // بانتظار الإنجاز
  COMPLETED = 'COMPLETED',   // تم الإنجاز والتسميع
  PARTIAL = 'PARTIAL',       // إنجاز جزئي
  MISSED = 'MISSED',         // لم يُنجز
}

// وتيرة الحفظ اليومية
export enum TargetPace {
  QUARTER_PAGE = 'QUARTER_PAGE', // ربع صفحة
  HALF_PAGE = 'HALF_PAGE',       // نصف صفحة
  ONE_PAGE = 'ONE_PAGE',         // صفحة واحدة (وجه)
  TWO_PAGES = 'TWO_PAGES',       // صفحتان (وجهان)
  HALF_HIZB = 'HALF_HIZB',       // نصف حزب
  ONE_HIZB = 'ONE_HIZB',         // حزب كامل
  CUSTOM = 'CUSTOM',             // مخصص
}

// تسميات حالات الخطة باللغة العربية
export const PLAN_STATUS_LABELS: Record<PlanStatus, string> = {
  [PlanStatus.DRAFT]: 'مسودة',
  [PlanStatus.ACTIVE]: 'خطة سارية',
  [PlanStatus.COMPLETED]: 'مكتملة بنجاح',
  [PlanStatus.CANCELLED]: 'ملغاة',
};

// ألوان شارات حالات الخطة
export const PLAN_STATUS_BADGES: Record<
  PlanStatus,
  { bg: string; text: string; border: string }
> = {
  [PlanStatus.DRAFT]: {
    bg: 'bg-slate-50',
    text: 'text-slate-700',
    border: 'border-slate-300',
  },
  [PlanStatus.ACTIVE]: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-300',
  },
  [PlanStatus.COMPLETED]: {
    bg: 'bg-blue-50',
    text: 'text-blue-800',
    border: 'border-blue-300',
  },
  [PlanStatus.CANCELLED]: {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-300',
  },
};

// تسميات وتيرة الحفظ باللغة العربية
export const TARGET_PACE_LABELS: Record<TargetPace, string> = {
  [TargetPace.QUARTER_PAGE]: 'ربع صفحة يومياً (براعم وتلقين)',
  [TargetPace.HALF_PAGE]: 'نصف صفحة يومياً (تأسيسي)',
  [TargetPace.ONE_PAGE]: 'صفحة واحدة (وجه) يومياً',
  [TargetPace.TWO_PAGES]: 'صفحتان (وجهان) يومياً',
  [TargetPace.HALF_HIZB]: 'نصف حزب يومياً (مكثف)',
  [TargetPace.ONE_HIZB]: 'حزب كامل يومياً (تثبيت وخاتمين)',
  [TargetPace.CUSTOM]: 'وتيرة مخصصة يدوياً',
};

// أسماء أيام الأسبوع باللغة العربية
export const DAY_OF_WEEK_LABELS: Record<DayOfWeek, string> = {
  [DayOfWeek.SUNDAY]: 'الأحد',
  [DayOfWeek.MONDAY]: 'الإثنين',
  [DayOfWeek.TUESDAY]: 'الثلاثاء',
  [DayOfWeek.WEDNESDAY]: 'الأربعاء',
  [DayOfWeek.THURSDAY]: 'الخميس',
  [DayOfWeek.FRIDAY]: 'الجمعة',
  [DayOfWeek.SATURDAY]: 'السبت',
};

export const DAILY_TARGET_STATUS_LABELS: Record<DailyTargetStatus, string> = {
  [DailyTargetStatus.PENDING]: 'قيد الانتظار',
  [DailyTargetStatus.COMPLETED]: 'مُنجز ومُسمّع',
  [DailyTargetStatus.PARTIAL]: 'مُنجز جزئياً',
  [DailyTargetStatus.MISSED]: 'فائت / لم يُنجز',
};

// تنسيقات أزرار وشارات حالة إنجاز الورد اليومي
export const DAILY_TARGET_STATUS_CONFIG: Record<
  DailyTargetStatus,
  { label: string; bg: string; text: string; border: string; activeBtn: string }
> = {
  [DailyTargetStatus.COMPLETED]: {
    label: 'مُنجز',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-300',
    activeBtn: 'bg-emerald-600 text-white font-black shadow-sm ring-2 ring-emerald-500/30',
  },
  [DailyTargetStatus.PARTIAL]: {
    label: 'جزئي',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-300',
    activeBtn: 'bg-amber-600 text-white font-black shadow-sm ring-2 ring-amber-500/30',
  },
  [DailyTargetStatus.MISSED]: {
    label: 'فائت',
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-300',
    activeBtn: 'bg-rose-600 text-white font-black shadow-sm ring-2 ring-rose-500/30',
  },
  [DailyTargetStatus.PENDING]: {
    label: 'قيد الانتظار',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-300',
    activeBtn: 'bg-slate-700 text-white font-black shadow-sm ring-2 ring-slate-500/30',
  },
};

// نطاق السورة والآيات القرآنية المستهدف
export interface QuranRangeTarget {
  surahNumber: number;
  surahName: string;
  fromAyah: number;
  toAyah: number;
  description?: string;
}

// تفاصيل الورد اليومي داخل الخطة
export interface IDailyPlanTarget {
  dayOfWeek: DayOfWeek;
  date: string;
  newMemorization?: QuranRangeTarget;
  minorReview?: QuranRangeTarget;
  majorReview?: QuranRangeTarget;
  status: DailyTargetStatus;
  notes?: string;
  verifiedAt?: string | null;
  verifiedBy?: string | null;
}

// كائن الخطة الأسبوعية الكامل
export interface WeeklyPlanItem {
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
    memorizedJuzCount?: number;
  };
  halaqah: {
    _id?: string;
    id: string;
    name: string;
    level: string;
  };
  teacher: {
    _id?: string;
    id: string;
    name: string;
    email?: string;
  };
  weekStartDate: string;
  weekEndDate: string;
  title?: string;
  targetPace: TargetPace;
  dailyTargets: IDailyPlanTarget[];
  status: PlanStatus;
  overallCompletionRate: number;
  notes?: string;
  aiRecommendation?: AIPlanAdvice;
  createdAt: string;
  updatedAt: string;
}

// توصية الذكاء الاصطناعي التربوية
export interface AIPlanAdvice {
  learningVelocity: 'HIGH' | 'STEADY' | 'STRUGGLING';
  primaryFocus: string;
  recommendedPace: TargetPace;
  pedagogicalAdvice: string;
  parentAdvice: string;
  generatedByAI: boolean;
}

// حمولة طلب اعتماد/توليد الخطة التكيفية بالذكاء الاصطناعي
export interface GenerateAdaptivePlanPayload {
  studentId: string;
  halaqahId?: string;
  weekStartDate: string;
  targetPace?: TargetPace;
  daysToInclude?: DayOfWeek[];
  startSurahNumber?: number;
  startAyahNumber?: number;
  saveImmediately?: boolean;
  notes?: string;
  aiRecommendation?: AIPlanAdvice;
  dailyTargets?: IDailyPlanTarget[];
}

// حمولة إنشاء خطة يدوية
export interface CreateManualPlanPayload {
  studentId: string;
  halaqahId: string;
  weekStartDate: string;
  targetPace?: TargetPace;
  title?: string;
  dailyTargets: Array<{
    dayOfWeek: DayOfWeek;
    date: string;
    newMemorization?: QuranRangeTarget;
    minorReview?: QuranRangeTarget;
    majorReview?: QuranRangeTarget;
    notes?: string;
  }>;
  notes?: string;
}

// حمولة تحديث حالة إنجاز الورد اليومي
export interface UpdateDailyTargetStatusPayload {
  dayOfWeek: DayOfWeek;
  status: DailyTargetStatus;
  notes?: string;
}

export interface StudentPlansHistoryResponse {
  plans: WeeklyPlanItem[];
  pagination: PaginationMeta;
}
