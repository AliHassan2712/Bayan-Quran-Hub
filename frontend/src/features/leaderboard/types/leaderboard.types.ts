export interface StudentRankItem {
  studentId: string;
  studentName: string;
  gender: 'MALE' | 'FEMALE';
  currentLevel: string;
  memorizedJuzCount: number;
  currentProgress?: {
    surah: string;
    ayah?: number;
    juz: number;
  };
  halaqahName: string;
  teacherName: string;
  averageScore: number;
  totalRecitations: number;
  passedRecitations: number;
  attendanceRate: number;
  compositeScore: number;
  badgeTitle: string;
  rank: number;
}

export interface LeaderboardPodium {
  first: StudentRankItem | null;
  second: StudentRankItem | null;
  third: StudentRankItem | null;
}

export interface LeaderboardResponseData {
  gender: 'MALE' | 'FEMALE';
  period: 'MONTHLY' | 'ALL_TIME';
  totalEligible: number;
  podium: LeaderboardPodium;
  leaderboard: StudentRankItem[];
}
