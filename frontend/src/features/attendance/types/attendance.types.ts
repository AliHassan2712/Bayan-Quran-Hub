import { PaginationMeta } from '@/shared';

export enum AttendanceStatus {
  PRESENT = 'PRESENT',   // حاضر
  ABSENT = 'ABSENT',     // غائب
  LATE = 'LATE',         // متأخر
  EXCUSED = 'EXCUSED',   // معذور (غياب مبرر)
}

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  [AttendanceStatus.PRESENT]: 'حاضر',
  [AttendanceStatus.ABSENT]: 'غائب',
  [AttendanceStatus.LATE]: 'متأخر',
  [AttendanceStatus.EXCUSED]: 'معذور',
};

export interface AttendanceStatusStyle {
  label: string;
  badge: {
    bg: string;
    text: string;
    border: string;
  };
  button: {
    active: string;
    inactive: string;
  };
  dotColor: string;
}

export const ATTENDANCE_STATUS_CONFIG: Record<AttendanceStatus, AttendanceStatusStyle> = {
  [AttendanceStatus.PRESENT]: {
    label: 'حاضر',
    badge: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-800',
      border: 'border-emerald-300',
    },
    button: {
      active: 'bg-emerald-600 text-white border-emerald-700 shadow-sm font-black ring-2 ring-emerald-500/30',
      inactive: 'bg-white text-emerald-900 border-slate-300 hover:border-emerald-400 hover:bg-emerald-50/50',
    },
    dotColor: 'bg-emerald-500',
  },
  [AttendanceStatus.ABSENT]: {
    label: 'غائب',
    badge: {
      bg: 'bg-rose-50',
      text: 'text-rose-800',
      border: 'border-rose-300',
    },
    button: {
      active: 'bg-rose-600 text-white border-rose-700 shadow-sm font-black ring-2 ring-rose-500/30',
      inactive: 'bg-white text-rose-900 border-slate-300 hover:border-rose-400 hover:bg-rose-50/50',
    },
    dotColor: 'bg-rose-500',
  },
  [AttendanceStatus.LATE]: {
    label: 'متأخر',
    badge: {
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-300',
    },
    button: {
      active: 'bg-amber-600 text-white border-amber-700 shadow-sm font-black ring-2 ring-amber-500/30',
      inactive: 'bg-white text-amber-900 border-slate-300 hover:border-amber-400 hover:bg-amber-50/50',
    },
    dotColor: 'bg-amber-500',
  },
  [AttendanceStatus.EXCUSED]: {
    label: 'معذور',
    badge: {
      bg: 'bg-blue-50',
      text: 'text-blue-800',
      border: 'border-blue-300',
    },
    button: {
      active: 'bg-blue-600 text-white border-blue-700 shadow-sm font-black ring-2 ring-blue-500/30',
      inactive: 'bg-white text-blue-900 border-slate-300 hover:border-blue-400 hover:bg-blue-50/50',
    },
    dotColor: 'bg-blue-500',
  },
};

export interface AttendanceStudentProfile {
  id: string;
  name: string;
  email?: string;
  currentLevel?: string;
  memorizedJuzCount?: number;
  currentProgress?: {
    currentSurah?: number;
    currentAyah?: number;
    juz?: number;
  };
}

export interface AttendanceRosterStudent {
  student: AttendanceStudentProfile;
  recordId: string | null;
  status: AttendanceStatus;
  notes: string;
  recordedBy: string | null;
  recordedAt: string | null;
  isRecorded: boolean;
}

export interface HalaqahAttendanceSummary {
  totalStudents: number;
  recordedCount: number;
  unrecordedCount: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  excusedCount: number;
  attendanceRate: number;
  isFullyRecorded: boolean;
}

export interface HalaqahAttendanceData {
  halaqah: {
    id: string;
    name: string;
    level: string;
    teacher?: {
      id: string;
      name: string;
    } | null;
  };
  date: string;
  summary: HalaqahAttendanceSummary;
  roster: AttendanceRosterStudent[];
}

export interface BulkAttendanceStudentEntry {
  studentId: string;
  status: AttendanceStatus;
  notes?: string;
}

export interface BulkAttendancePayload {
  halaqahId: string;
  date: string;
  records: BulkAttendanceStudentEntry[];
}

export interface StudentAttendanceStats {
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  attendanceRate: number;
}

export interface StudentAttendanceRecord {
  id: string;
  date: string;
  status: AttendanceStatus;
  notes: string;
  halaqah: {
    id: string;
    name: string;
  } | null;
  recordedBy: string | null;
  createdAt: string;
}

export interface StudentAttendanceHistoryResponse {
  stats: StudentAttendanceStats;
  records: StudentAttendanceRecord[];
  pagination: PaginationMeta;
}

export interface CenterAttendanceOverviewStats {
  date: string;
  totalActiveStudents: number;
  totalHalaqat: number;
  recordedHalaqatCount: number;
  missingHalaqatCount: number;
  totalRecordedStudents: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  centerAttendanceRate: number;
}
