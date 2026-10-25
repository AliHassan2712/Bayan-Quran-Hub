import { PaginationMeta, PaginatedResult } from '@/shared';

export enum RecitationType {
  NEW_MEMORIZATION = 'NEW_MEMORIZATION', // حفظ جديد
  MINOR_REVIEW = 'MINOR_REVIEW',         // مراجعة صغرى
  MAJOR_REVIEW = 'MAJOR_REVIEW',         // مراجعة كبرى / تثبيت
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

export const RECITATION_TYPE_LABELS: Record<RecitationType, string> = {
  [RecitationType.NEW_MEMORIZATION]: 'حفظ جديد',
  [RecitationType.MINOR_REVIEW]: 'مراجعة صغرى',
  [RecitationType.MAJOR_REVIEW]: 'مراجعة كبرى (تثبيت)',
  [RecitationType.TEST]: 'اختبار مرحلي',
};

export const RECITATION_TYPE_BADGES: Record<
  RecitationType,
  { bg: string; text: string; border: string }
> = {
  [RecitationType.NEW_MEMORIZATION]: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
  },
  [RecitationType.MINOR_REVIEW]: {
    bg: 'bg-blue-50',
    text: 'text-blue-800',
    border: 'border-blue-200',
  },
  [RecitationType.MAJOR_REVIEW]: {
    bg: 'bg-bayan-gold/15',
    text: 'text-bayan-gold-darker',
    border: 'border-bayan-gold/40',
  },
  [RecitationType.TEST]: {
    bg: 'bg-purple-50',
    text: 'text-purple-800',
    border: 'border-purple-200',
  },
};

export const RECITATION_RATING_LABELS: Record<RecitationRating, string> = {
  [RecitationRating.EXCELLENT]: 'ممتاز (95-100)',
  [RecitationRating.VERY_GOOD]: 'جيد جداً (85-94)',
  [RecitationRating.GOOD]: 'جيد (75-84)',
  [RecitationRating.ACCEPTABLE]: 'مقبول (65-74)',
  [RecitationRating.NEEDS_REPETITION]: 'يحتاج إعادة تسميع',
};

export const RECITATION_RATING_BADGES: Record<
  RecitationRating,
  { bg: string; text: string; border: string; dot: string }
> = {
  [RecitationRating.EXCELLENT]: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
  },
  [RecitationRating.VERY_GOOD]: {
    bg: 'bg-teal-50',
    text: 'text-teal-800',
    border: 'border-teal-200',
    dot: 'bg-teal-500',
  },
  [RecitationRating.GOOD]: {
    bg: 'bg-blue-50',
    text: 'text-blue-800',
    border: 'border-blue-200',
    dot: 'bg-blue-500',
  },
  [RecitationRating.ACCEPTABLE]: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
  },
  [RecitationRating.NEEDS_REPETITION]: {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
  },
};

export interface IMistakeDetail {
  surah?: string;
  ayah?: number;
  mistakeType: MistakeType;
  description?: string;
}

export interface RecitationSessionItem {
  id: string;
  student: {
    id: string;
    name: string;
    level?: string;
    memorizedJuzCount?: number;
  } | null;
  halaqah: {
    id: string;
    name: string;
    level?: string;
  } | null;
  teacher: {
    id: string;
    name: string;
  } | null;
  weeklyPlan?: {
    id: string;
    title: string;
    completionRate: number;
  } | null;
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
  score: number;
  rating: RecitationRating;
  passed: boolean;
  notes?: string;
  sessionDate: string;
  createdAt: string;
}

export interface RecitationSessionsResponse {
  sessions: RecitationSessionItem[];
  pagination: PaginationMeta;
}

export interface StudentRecitationSummary {
  totalSessions: number;
  passedSessions: number;
  passRate: number;
  averageScore: number;
  totalMemorizationMistakes: number;
  totalTajweedMistakes: number;
  totalAlerts: number;
  newMemorizationCount: number;
  reviewCount: number;
  latestSession: RecitationSessionItem | null;
  recentSessions: RecitationSessionItem[];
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
  sessionDate?: string;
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
  score?: number;
  rating?: RecitationRating;
  passed?: boolean;
  notes?: string;
}

export interface RecitationFilters {
  studentId?: string;
  halaqahId?: string;
  teacherId?: string;
  sessionType?: string;
  rating?: string;
  passed?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}
