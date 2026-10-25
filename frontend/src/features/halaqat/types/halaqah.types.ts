import { PaginationMeta, PaginatedResult } from '@/shared';

export enum HalaqahLevel {
  COMPREHENSIVE = 'COMPREHENSIVE',
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
  IJAZAH = 'IJAZAH',
}

export enum HalaqahStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  COMPLETED = 'COMPLETED',
}

export enum HalaqahGender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  MIXED = 'MIXED',
}

export enum ScheduleDay {
  SATURDAY = 'SATURDAY',
  SUNDAY = 'SUNDAY',
  MONDAY = 'MONDAY',
  TUESDAY = 'TUESDAY',
  WEDNESDAY = 'WEDNESDAY',
  THURSDAY = 'THURSDAY',
  FRIDAY = 'FRIDAY',
}

export const HALAQAH_LEVEL_LABELS: Record<HalaqahLevel, string> = {
  [HalaqahLevel.COMPREHENSIVE]: 'شاملة (حفظ وتلاوة وتسميع - كافة المستويات والأعمار)',
  [HalaqahLevel.BEGINNER]: 'تلقين وتأسيس',
  [HalaqahLevel.INTERMEDIATE]: 'حفظ ومراجعة',
  [HalaqahLevel.ADVANCED]: 'تثبيت وإتقان',
  [HalaqahLevel.IJAZAH]: 'إجازة وقراءات',
};

export const HALAQAH_LEVEL_BADGES: Record<
  HalaqahLevel,
  { bg: string; text: string; border: string }
> = {
  [HalaqahLevel.COMPREHENSIVE]: {
    bg: 'bg-bayan-olive-50',
    text: 'text-bayan-olive-800',
    border: 'border-bayan-olive-200',
  },
  [HalaqahLevel.BEGINNER]: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
  },
  [HalaqahLevel.INTERMEDIATE]: {
    bg: 'bg-blue-50',
    text: 'text-blue-800',
    border: 'border-blue-200',
  },
  [HalaqahLevel.ADVANCED]: {
    bg: 'bg-bayan-gold-50',
    text: 'text-bayan-gold-800',
    border: 'border-bayan-gold-200',
  },
  [HalaqahLevel.IJAZAH]: {
    bg: 'bg-purple-50',
    text: 'text-purple-800',
    border: 'border-purple-200',
  },
};

export const HALAQAH_STATUS_LABELS: Record<HalaqahStatus, string> = {
  [HalaqahStatus.ACTIVE]: 'نشطة ومستمرة',
  [HalaqahStatus.SUSPENDED]: 'معلقة مؤقتاً',
  [HalaqahStatus.COMPLETED]: 'مكتملة الدورة',
};

export const HALAQAH_GENDER_LABELS: Record<HalaqahGender, string> = {
  [HalaqahGender.MALE]: 'بنين',
  [HalaqahGender.FEMALE]: 'بنات',
  [HalaqahGender.MIXED]: 'براعم مختلط',
};

export const SCHEDULE_DAY_LABELS: Record<ScheduleDay, string> = {
  [ScheduleDay.SATURDAY]: 'السبت',
  [ScheduleDay.SUNDAY]: 'الأحد',
  [ScheduleDay.MONDAY]: 'الإثنين',
  [ScheduleDay.TUESDAY]: 'الثلاثاء',
  [ScheduleDay.WEDNESDAY]: 'الأربعاء',
  [ScheduleDay.THURSDAY]: 'الخميس',
  [ScheduleDay.FRIDAY]: 'الجمعة',
};

export interface HalaqahSchedule {
  days: ScheduleDay[];
  startTime: string;
  endTime: string;
  room: string;
}

export interface HalaqahTeacher {
  id: string;
  name: string;
  email: string;
  phone?: string;
}

export interface HalaqahSupervisor {
  id: string;
  name: string;
  email: string;
}

export interface Halaqah {
  id: string;
  name: string;
  teacher: HalaqahTeacher | null;
  supervisor: HalaqahSupervisor | null;
  level: HalaqahLevel;
  gender: HalaqahGender;
  capacity: number;
  currentEnrolledCount: number;
  schedule: HalaqahSchedule;
  status: HalaqahStatus;
  description?: string;
  createdAt: string;
}

export interface HalaqatMetrics {
  totalHalaqat: number;
  activeHalaqat: number;
  maleHalaqat?: number;
  femaleHalaqat?: number;
  levelCounts?: Record<string, number>;
}

export interface PaginatedHalaqatResponse extends PaginatedResult<Halaqah> {
  halaqat?: Halaqah[];
  metrics?: HalaqatMetrics;
}

export interface HalaqahFilters {
  status?: string;
  level?: string;
  gender?: string;
  teacherId?: string;
  search?: string;
  page?: number;
  limit?: number;
}
