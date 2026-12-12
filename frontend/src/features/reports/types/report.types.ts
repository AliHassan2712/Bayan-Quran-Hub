// سياق بيانات الطالب المرسلة لتوليد التقرير الشهري الذكي
export interface StudentReportContext {
  studentId: string;
  studentName: string;
  currentLevel: string;
  memorizedJuzCount: number;
  halaqahName: string;
  teacherName: string;
  monthName?: string;
  recitationSummary: {
    totalSessions: number;
    passedSessions: number;
    passRate: number;
    averageScore: number;
    totalMemorizationMistakes: number;
    totalTajweedMistakes: number;
    surahsCovered: string[];
    recentScores: number[];
  };
  attendanceSummary: {
    totalDays: number;
    presentDays: number;
    lateDays: number;
    absentDays: number;
    excusedDays: number;
    attendanceRate: number;
  };
  weeklyPlanSummary?: {
    activePace?: string;
    overallCompletionRate?: number;
    targetTitle?: string;
  };
  alertsCount: number;
}

// نتيجة التقرير الشهري التربوي المولّد بالذكاء الاصطناعي
export interface AIReportResult {
  executiveSummary: string;
  overallGrade: 'ممتاز مرتفع (A+)' | 'ممتاز (A)' | 'جيد جداً (B+)' | 'جيد (B)' | 'يحتاج متابعة وتثبيت (C)';
  memorizationAnalysis: string;
  tajweedAnalysis: string;
  attendanceBehavior: string;
  keyStrengths: string[];
  areasForImprovement: string[];
  teacherRecommendations: string;
  parentGuidance: string;
  nextMonthMilestone: string;
  generatedByAI: boolean;
  generatedAt: string;
}

export interface StudentMonthlyReportResponse {
  context: StudentReportContext;
  report: AIReportResult;
}

export interface WeeklyBucketProgress {
  weekLabel: string;
  totalSessions: number;
  averageScore: number;
  passRate: number;
  memorizationMistakes: number;
  tajweedMistakes: number;
}

export interface LevelDistributionItem {
  level: string;
  count: number;
  percentage: number;
}

// الرؤى والتوصيات الاستراتيجية المولّدة بالذكاء الاصطناعي للتحليلات العامة
export interface AnalyticsAIInsights {
  executiveSummary: string;
  trendAnalysis: string;
  weaknessDiagnosis: string;
  strategicRecommendations: string[];
  predictedOutlook: string;
  generatedByAI: boolean;
  generatedAt: string;
}

// هيكل التحليلات المؤسسية الشاملة
export interface InstitutionalAnalytics {
  weeklyProgress: WeeklyBucketProgress[];
  levelDistribution: LevelDistributionItem[];
  attendance: {
    present: number;
    late: number;
    absent: number;
    excused: number;
    total: number;
    overallRate: number;
  };
  mistakeRatio: {
    memorizationPercentage: number;
    tajweedPercentage: number;
    totalMistakes: number;
  };
  alerts: {
    open: number;
    resolved: number;
  };
  totalRecitationsCount: number;
  aiInsights?: AnalyticsAIInsights;
}

export interface ReportStudentOption {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  studentPin?: string;
  currentLevel: string;
  memorizedJuzCount: number;
  halaqahName: string;
}
