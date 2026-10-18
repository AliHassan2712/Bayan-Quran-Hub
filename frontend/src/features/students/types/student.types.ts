import { PaginationMeta, PaginatedResult } from '@/shared';

export enum StudentQuranLevel {
  TALQEEN_BEGINNER = 'TALQEEN_BEGINNER',
  JUZ_AMMA_TABARAK = 'JUZ_AMMA_TABARAK',
  FIVE_AJZAA = 'FIVE_AJZAA',
  TEN_AJZAA = 'TEN_AJZAA',
  FIFTEEN_AJZAA = 'FIFTEEN_AJZAA',
  TWENTY_AJZAA = 'TWENTY_AJZAA',
  KHATMAH = 'KHATMAH',
  IJAZAH_SEEKER = 'IJAZAH_SEEKER',
}

export enum EnrollmentStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  GRADUATED = 'GRADUATED',
}

export enum StudentGender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
}

export const STUDENT_QURAN_LEVEL_LABELS: Record<StudentQuranLevel, string> = {
  [StudentQuranLevel.TALQEEN_BEGINNER]: 'تلقين وبراعم (جزء عم)',
  [StudentQuranLevel.JUZ_AMMA_TABARAK]: 'عم وتبارك (جزئين)',
  [StudentQuranLevel.FIVE_AJZAA]: 'خمسة أجزاء',
  [StudentQuranLevel.TEN_AJZAA]: 'عشرة أجزاء',
  [StudentQuranLevel.FIFTEEN_AJZAA]: 'خمسة عشر جزءاً',
  [StudentQuranLevel.TWENTY_AJZAA]: 'عشرون جزءاً',
  [StudentQuranLevel.KHATMAH]: 'خاتم للقرآن الكريم',
  [StudentQuranLevel.IJAZAH_SEEKER]: 'تأهيل وإجازة بالسند',
};

export const STUDENT_QURAN_LEVEL_BADGES: Record<
  StudentQuranLevel,
  { bg: string; text: string; border: string }
> = {
  [StudentQuranLevel.TALQEEN_BEGINNER]: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
  },
  [StudentQuranLevel.JUZ_AMMA_TABARAK]: {
    bg: 'bg-teal-50',
    text: 'text-teal-800',
    border: 'border-teal-200',
  },
  [StudentQuranLevel.FIVE_AJZAA]: {
    bg: 'bg-blue-50',
    text: 'text-blue-800',
    border: 'border-blue-200',
  },
  [StudentQuranLevel.TEN_AJZAA]: {
    bg: 'bg-indigo-50',
    text: 'text-indigo-800',
    border: 'border-indigo-200',
  },
  [StudentQuranLevel.FIFTEEN_AJZAA]: {
    bg: 'bg-purple-50',
    text: 'text-purple-800',
    border: 'border-purple-200',
  },
  [StudentQuranLevel.TWENTY_AJZAA]: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
  },
  [StudentQuranLevel.KHATMAH]: {
    bg: 'bg-bayan-gold/15',
    text: 'text-bayan-gold-darker',
    border: 'border-bayan-gold/40',
  },
  [StudentQuranLevel.IJAZAH_SEEKER]: {
    bg: 'bg-bayan-olive/15',
    text: 'text-bayan-olive',
    border: 'border-bayan-olive/40',
  },
};

export const ENROLLMENT_STATUS_LABELS: Record<EnrollmentStatus, string> = {
  [EnrollmentStatus.ACTIVE]: 'منتظم ومستمر',
  [EnrollmentStatus.SUSPENDED]: 'منقطع مؤقتاً',
  [EnrollmentStatus.GRADUATED]: 'خريج مجاز',
};

export const ENROLLMENT_STATUS_BADGES: Record<
  EnrollmentStatus,
  { bg: string; text: string; border: string }
> = {
  [EnrollmentStatus.ACTIVE]: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
  },
  [EnrollmentStatus.SUSPENDED]: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
  },
  [EnrollmentStatus.GRADUATED]: {
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
  },
};

export const STUDENT_GENDER_LABELS: Record<StudentGender, string> = {
  [StudentGender.MALE]: 'ذكر (بنين)',
  [StudentGender.FEMALE]: 'أنثى (بنات)',
};

export interface IStudentProgress {
  surah: string;
  ayah?: number;
  juz: number;
}

export interface IPreviousHalaqahItem {
  halaqah: {
    id?: string;
    _id?: string;
    name: string;
    level?: string;
  };
  joinedAt: string;
  leftAt: string;
  reason?: string;
}

export interface StudentItem {
  id: string;
  userId?: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    isActive: boolean;
  } | null;
  parent?: {
    id: string;
    name: string;
    email: string;
    phone?: string;
  } | null;
  halaqah: {
    id: string;
    name: string;
    level: string;
    teacher?: {
      id: string;
      name: string;
      phone?: string;
    } | null;
    schedule?: {
      days: string[];
      startTime: string;
      endTime: string;
      room: string;
    };
    capacity: number;
    currentEnrolledCount: number;
  } | null;
  gender: StudentGender;
  birthDate?: string;
  currentLevel: StudentQuranLevel;
  memorizedJuzCount: number;
  currentProgress?: IStudentProgress;
  enrollmentStatus: EnrollmentStatus;
  enrollmentDate: string;
  emergencyPhone?: string;
  address?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentDetail extends StudentItem {
  previousHalaqat?: IPreviousHalaqahItem[];
}

export interface StudentMetrics {
  totalStudents: number;
  activeStudents: number;
  graduatedStudents: number;
  suspendedStudents: number;
  levelCounts: Record<string, number>;
}

export interface StudentsListResponse extends PaginatedResult<StudentItem> {
  students?: StudentItem[];
  metrics?: StudentMetrics;
}

export interface AvailableStudentUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
}

export interface EnrollStudentPayload {
  userId: string;
  halaqahId: string;
  parentId?: string | null;
  gender: StudentGender;
  birthDate?: string | null;
  currentLevel: StudentQuranLevel;
  memorizedJuzCount: number;
  currentProgress?: IStudentProgress;
  emergencyPhone?: string;
  address?: string;
  notes?: string;
}

export interface UpdateStudentPayload {
  halaqahId?: string;
  parentId?: string | null;
  gender?: StudentGender;
  birthDate?: string | null;
  currentLevel?: StudentQuranLevel;
  memorizedJuzCount?: number;
  currentProgress?: IStudentProgress;
  enrollmentStatus?: EnrollmentStatus;
  emergencyPhone?: string;
  address?: string;
  notes?: string;
  transferReason?: string;
}
