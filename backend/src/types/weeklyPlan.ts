import { Document, Types } from 'mongoose';

export enum PlanStatus {
  DRAFT = 'DRAFT',           // مسودة لم تُعتمد
  ACTIVE = 'ACTIVE',         // خطة نشطة ومعتمدة للأسبوع الحالي
  COMPLETED = 'COMPLETED',   // خطة مكتملة
  CANCELLED = 'CANCELLED',   // خطة ملغاة / مستبدلة
}

export enum DayOfWeek {
  SUNDAY = 'SUNDAY',         // الأحد
  MONDAY = 'MONDAY',         // الإثنين
  TUESDAY = 'TUESDAY',       // الثلاثاء
  WEDNESDAY = 'WEDNESDAY',   // الأربعاء
  THURSDAY = 'THURSDAY',     // الخميس
  FRIDAY = 'FRIDAY',         // الجمعة
  SATURDAY = 'SATURDAY',     // السبت
}

export enum DailyTargetStatus {
  PENDING = 'PENDING',       // بانتظار الإنجاز والتسميع
  COMPLETED = 'COMPLETED',   // مكتمل ومُسمّع بنجاح
  PARTIAL = 'PARTIAL',       // مُنجز جزئياً
  MISSED = 'MISSED',         // لم يُنجز / متأخر
}

export enum TargetPace {
  QUARTER_PAGE = 'QUARTER_PAGE', // ربع صفحة يومياً (براعم وتلقين)
  HALF_PAGE = 'HALF_PAGE',       // نصف صفحة يومياً
  ONE_PAGE = 'ONE_PAGE',         // صفحة واحدة يومياً (وجه)
  TWO_PAGES = 'TWO_PAGES',       // صفحتان يومياً (وجهان)
  HALF_HIZB = 'HALF_HIZB',       // نصف حزب (للمتقدمين)
  ONE_HIZB = 'ONE_HIZB',         // حزب كامل (للخاتمين والتثبيت)
  CUSTOM = 'CUSTOM',             // وتيرة مخصصة
}

export interface QuranRangeTarget {
  surahNumber: number;
  surahName: string;
  fromAyah: number;
  toAyah: number;
  description?: string;
}

export interface IDailyPlanTarget {
  dayOfWeek: DayOfWeek;
  date: Date;
  newMemorization?: QuranRangeTarget; // حفظ جديد
  minorReview?: QuranRangeTarget;     // مراجعة صغرى (آخر 5-10 أوجه)
  majorReview?: QuranRangeTarget;     // مراجعة كبرى / تثبيت الأجزاء السابقة
  status: DailyTargetStatus;
  notes?: string;
  verifiedAt?: Date;
  verifiedBy?: Types.ObjectId;
  recitationSession?: Types.ObjectId;
  score?: number;
}

export interface AIPlanAdvice {
  learningVelocity: 'HIGH' | 'STEADY' | 'STRUGGLING';
  primaryFocus: string;
  recommendedPace: TargetPace;
  pedagogicalAdvice: string;
  parentAdvice: string;
  generatedByAI: boolean;
}

export interface IWeeklyPlan extends Document {
  student: Types.ObjectId;
  halaqah: Types.ObjectId;
  teacher: Types.ObjectId;
  weekStartDate: Date;
  weekEndDate: Date;
  title?: string;
  targetPace: TargetPace;
  dailyTargets: IDailyPlanTarget[];
  status: PlanStatus;
  overallCompletionRate: number; // 0 - 100
  notes?: string;
  aiRecommendation?: AIPlanAdvice;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateWeeklyPlanPayload {
  studentId: string;
  halaqahId: string;
  weekStartDate: string | Date;
  targetPace?: TargetPace;
  title?: string;
  dailyTargets: Array<{
    dayOfWeek: DayOfWeek;
    date: string | Date;
    newMemorization?: QuranRangeTarget;
    minorReview?: QuranRangeTarget;
    majorReview?: QuranRangeTarget;
    notes?: string;
  }>;
  notes?: string;
}

export interface GenerateAdaptivePlanPayload {
  studentId: string;
  halaqahId?: string;
  weekStartDate: string | Date;
  targetPace: TargetPace;
  daysToInclude?: DayOfWeek[]; // Default: Sunday to Thursday
  startSurahNumber?: number;   // If omitted, uses student.currentProgress
  startAyahNumber?: number;
  notes?: string;
  aiRecommendation?: AIPlanAdvice;
}

export interface UpdateDailyTargetStatusPayload {
  dayOfWeek: DayOfWeek;
  status: DailyTargetStatus;
  notes?: string;
}

export interface UpdateWeeklyPlanPayload {
  title?: string;
  status?: PlanStatus;
  notes?: string;
  dailyTargets?: IDailyPlanTarget[];
}
