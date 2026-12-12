import { Document, Types } from 'mongoose';

// حالات الخطة الأسبوعية المعتمدة في النظام
export enum PlanStatus {
  DRAFT = 'DRAFT',           // مسودة لم تُعتمد
  ACTIVE = 'ACTIVE',         // خطة نشطة ومعتمدة للأسبوع الحالي
  COMPLETED = 'COMPLETED',   // خطة مكتملة
  CANCELLED = 'CANCELLED',   // خطة ملغاة / مستبدلة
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

// حالة إنجاز الورد اليومي للطالب
export enum DailyTargetStatus {
  PENDING = 'PENDING',       // بانتظار الإنجاز والتسميع
  COMPLETED = 'COMPLETED',   // مكتمل ومُسمّع بنجاح
  PARTIAL = 'PARTIAL',       // مُنجز جزئياً
  MISSED = 'MISSED',         // لم يُنجز / متأخر
}

// وتيرة الحفظ اليومية الموصى بها
export enum TargetPace {
  QUARTER_PAGE = 'QUARTER_PAGE', // ربع صفحة يومياً (براعم وتلقين)
  HALF_PAGE = 'HALF_PAGE',       // نصف صفحة يومياً
  ONE_PAGE = 'ONE_PAGE',         // صفحة واحدة يومياً (وجه)
  TWO_PAGES = 'TWO_PAGES',       // صفحتان يومياً (وجهان)
  HALF_HIZB = 'HALF_HIZB',       // نصف حزب (للمتقدمين)
  ONE_HIZB = 'ONE_HIZB',         // حزب كامل (للخاتمين والتثبيت)
  CUSTOM = 'CUSTOM',             // وتيرة مخصصة
}

// نطاق الآيات القرآنية المستهدف (سورة ومن آية إلى آية)
export interface QuranRangeTarget {
  surahNumber: number;
  surahName: string;
  fromAyah: number;
  toAyah: number;
  description?: string;
}

// هيكل الورد اليومي داخل الخطة الأسبوعية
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

// التوصية والتشخيص التربوي الصادر من الذكاء الاصطناعي
export interface AIPlanAdvice {
  learningVelocity: 'HIGH' | 'STEADY' | 'STRUGGLING';
  primaryFocus: string;
  recommendedPace: TargetPace;
  pedagogicalAdvice: string;
  parentAdvice: string;
  generatedByAI: boolean;
}

// واجهة وثيقة الخطة الأسبوعية في MongoDB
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
  overallCompletionRate: number; // نسبة الإنجاز الإجمالية من 0 إلى 100
  notes?: string;
  aiRecommendation?: AIPlanAdvice;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// بيانات إنشاء خطة يدوية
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

// بيانات توليد واعتماد خطة ذكية عبر الذكاء الاصطناعي
export interface GenerateAdaptivePlanPayload {
  studentId: string;
  halaqahId?: string;
  weekStartDate: string | Date;
  targetPace?: TargetPace;
  daysToInclude?: DayOfWeek[]; // الافتراضي: من الأحد إلى الخميس
  startSurahNumber?: number;   // إذا حُذف، يُستنتج من تقدم الطالب الحالي
  startAyahNumber?: number;
  notes?: string;
  aiRecommendation?: AIPlanAdvice;
  dailyTargets?: Array<{
    dayOfWeek: DayOfWeek;
    date: string | Date;
    newMemorization?: QuranRangeTarget;
    minorReview?: QuranRangeTarget;
    majorReview?: QuranRangeTarget;
    notes?: string;
  }>;
}

// بيانات تحديث حالة إنجاز ورد يوم واحد
export interface UpdateDailyTargetStatusPayload {
  dayOfWeek: DayOfWeek;
  status: DailyTargetStatus;
  notes?: string;
}

// بيانات تعديل معلومات الخطة الأسبوعية
export interface UpdateWeeklyPlanPayload {
  title?: string;
  status?: PlanStatus;
  notes?: string;
  dailyTargets?: IDailyPlanTarget[];
}
