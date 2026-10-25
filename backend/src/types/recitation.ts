import { Document, Types } from 'mongoose';

export enum RecitationType {
  NEW_MEMORIZATION = 'NEW_MEMORIZATION', // حفظ جديد
  MINOR_REVIEW = 'MINOR_REVIEW',         // مراجعة صغرى (الألواح القريبة)
  MAJOR_REVIEW = 'MAJOR_REVIEW',         // مراجعة كبرى (أجزاء سابقة وتثبيت)
  TEST = 'TEST',                         // اختبار مرحلي / إجازة
}

export enum RecitationRating {
  EXCELLENT = 'EXCELLENT',               // ممتاز (95 - 100)
  VERY_GOOD = 'VERY_GOOD',               // جيد جداً (85 - 94)
  GOOD = 'GOOD',                         // جيد (75 - 84)
  ACCEPTABLE = 'ACCEPTABLE',             // مقبول (65 - 74)
  NEEDS_REPETITION = 'NEEDS_REPETITION', // يحتاج إعادة تسميع (أقل من 65)
}

export enum MistakeType {
  MEMORIZATION = 'MEMORIZATION', // خطأ حفظ ونسيان وتوقف
  TAJWEED = 'TAJWEED',           // خطأ تجويد ومخارج وصفات
  ALERT = 'ALERT',               // تنبيه خفيف
}

export interface IMistakeDetail {
  surah?: string;
  ayah?: number;
  mistakeType: MistakeType;
  description?: string;
}

export interface IRecitationSession extends Document {
  student: Types.ObjectId;
  halaqah: Types.ObjectId;
  teacher: Types.ObjectId;
  weeklyPlan?: Types.ObjectId;
  planTargetDay?: string;
  planTargetType?: string;
  sessionType: RecitationType;
  fromSurah: string;
  fromAyah: number;
  toSurah: string;
  toAyah: number;
  memorizationMistakes: number;
  tajweedMistakes: number;
  alertMistakes: number;
  mistakesDetails?: IMistakeDetail[];
  score: number;
  rating: RecitationRating;
  passed: boolean;
  notes?: string;
  sessionDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateRecitationPayload {
  studentId: string;
  halaqahId: string;
  teacherId?: string;
  weeklyPlanId?: string;
  planTargetDay?: string;
  planTargetType?: string;
  sessionType: RecitationType;
  fromSurah: string;
  fromAyah: number;
  toSurah: string;
  toAyah: number;
  memorizationMistakes?: number;
  tajweedMistakes?: number;
  alertMistakes?: number;
  mistakesDetails?: IMistakeDetail[];
  score?: number;
  rating?: RecitationRating;
  passed?: boolean;
  notes?: string;
  sessionDate?: string | Date;
}

export interface UpdateRecitationPayload {
  sessionType?: RecitationType;
  fromSurah?: string;
  fromAyah?: number;
  toSurah?: string;
  toAyah?: number;
  memorizationMistakes?: number;
  tajweedMistakes?: number;
  alertMistakes?: number;
  mistakesDetails?: IMistakeDetail[];
  score?: number;
  rating?: RecitationRating;
  passed?: boolean;
  notes?: string;
}

export interface RecitationFilters {
  studentId?: string;
  halaqahId?: string;
  teacherId?: string;
  sessionType?: RecitationType;
  rating?: RecitationRating;
  passed?: boolean;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}
