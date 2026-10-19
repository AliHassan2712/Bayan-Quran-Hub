export interface EnrichedChild {
  id: string;
  _id: string;
  user: {
    _id?: string;
    id?: string;
    name: string;
    email?: string;
    phone?: string;
    role?: string;
    studentPin?: string;
  };
  gender?: string;
  birthDate?: string;
  currentLevel: string;
  memorizedJuzCount: number;
  currentProgress?: {
    surah: string;
    ayah: number;
    juz: number;
  };
  currentHalaqah?: {
    _id?: string;
    name: string;
    level?: string;
    schedule?: string;
    room?: string;
    teacher?: {
      _id?: string;
      name: string;
      phone?: string;
      email?: string;
    };
  };
  recitationMetrics: {
    totalSessions: number;
    recentAverageScore: number;
    recentSessions: Array<{
      _id: string;
      score: number;
      passed: boolean;
      sessionDate: string;
      surah: string;
      fromAyah: number;
      toAyah: number;
    }>;
    lastSession: {
      score: number;
      passed: boolean;
      sessionDate: string;
      surah: string;
      fromAyah: number;
      toAyah: number;
    } | null;
  };
  attendanceMetrics: {
    totalDays: number;
    attendanceRate: number;
    recentAbsencesCount: number;
    recentRecords: Array<{
      _id: string;
      date: string;
      status: string;
      notes?: string;
    }>;
  };
  activeWeeklyPlan: {
    _id?: string;
    title: string;
    targetPace: string;
    overallCompletionRate: number;
    weekStartDate: string;
    weekEndDate: string;
    dailyTargets?: Array<{
      dayOfWeek: string;
      date: string;
      status: string;
      newMemorization?: { surahName: string; fromAyah: number; toAyah: number };
      minorReview?: { surahName: string; fromAyah: number; toAyah: number };
    }>;
    aiRecommendation?: {
      learningVelocity?: string;
      primaryFocus?: string;
      pedagogicalAdvice?: string;
      parentAdvice?: string;
      generatedByAI?: boolean;
    };
  } | null;
  openAlertsCount: number;
}

export interface SwitchTokenResponse {
  token: string;
  childName: string;
  childId: string;
  studentId: string;
}

export interface UpdatePinPayload {
  newPin: string;
}

export interface AbsenceExcusePayload {
  date: string;
  reason: string;
}
