export interface JuzMilestone {
  juzNumber: number;
  name: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'LOCKED';
  isGolden: boolean;
  checkpointTitle: string | null;
}

export interface DailyQuranRange {
  surahNumber?: number;
  surahName: string;
  fromAyah: number;
  toAyah: number;
  description?: string;
}

export interface TodayPlanTarget {
  dayOfWeek: string;
  date: string;
  newMemorization?: DailyQuranRange | null;
  minorReview?: DailyQuranRange | null;
  majorReview?: DailyQuranRange | null;
  status: string;
  score?: number | null;
  verifiedAt?: string | null;
  notes?: string;
  planTitle: string;
  planId?: string;
  completionRate: number;
}

export interface StudentStats {
  streakDays: number;
  attendanceRate: number;
  totalRecitations: number;
  recentAvgScore: number;
  lastSession: {
    score: number;
    passed: boolean;
    sessionDate: string;
    surah: string;
    fromAyah: number;
    toAyah: number;
    notes?: string;
    teacher?: { name: string };
  } | null;
}

export interface StudentBadge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  earnedAt?: string;
}

export interface StudentJourneyData {
  student: {
    id: string;
    _id: string;
    name: string;
    email?: string;
    currentLevel: string;
    memorizedJuzCount: number;
    currentProgress?: {
      surah: string;
      ayah: number;
      juz: number;
    };
    currentHalaqah?: {
      _id: string;
      name: string;
      level?: string;
      schedule?:
        | {
            days?: string[];
            startTime?: string;
            endTime?: string;
            room?: string;
          }
        | string;
      room?: string;
      teacher?: {
        name: string;
        phone?: string;
      };
    };
  };
  journey: {
    totalAjza: number;
    memorizedAjza: number;
    completionPercentage: number;
    juzMap: JuzMilestone[];
  };
  todayTarget: TodayPlanTarget | null;
  stats: StudentStats;
  badges: StudentBadge[];
  availableStudents?: Array<{ id: string; name: string; halaqahName: string }>;
}
