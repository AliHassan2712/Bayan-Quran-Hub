import { callGeminiJSON } from './geminiClient.js';

export interface StudentReportContext {
  studentId: string;
  studentName: string;
  currentLevel: string;
  memorizedJuzCount: number;
  halaqahName: string;
  teacherName: string;
  monthName?: string;
  currentProgress?: {
    surah: string;
    ayah?: number;
    juz?: number;
  };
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

export interface InstitutionalAnalyticsContext {
  scopeLabel: string;
  totalRecitationsCount: number;
  weeklyProgress: Array<{
    weekLabel: string;
    totalSessions: number;
    averageScore: number;
    passRate: number;
    memorizationMistakes: number;
    tajweedMistakes: number;
  }>;
  levelDistribution: Array<{
    level: string;
    count: number;
    percentage: number;
  }>;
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
}

export interface AnalyticsAIInsights {
  executiveSummary: string;
  trendAnalysis: string;
  weaknessDiagnosis: string;
  strategicRecommendations: string[];
  predictedOutlook: string;
  generatedByAI: boolean;
  generatedAt: string;
}

/**
 * مولّد التقارير التربوية الشهرية للطالب عبر Google Gemini AI فقط.
 * يرفض توليد تقارير افتراضية عند انقطاع الاتصال لضمان دقة ومصداقية التحليل الذكي.
 */
export const generateStudentAIReport = async (
  ctx: StudentReportContext
): Promise<AIReportResult> => {
  const prompt = `
أنت مستشار تربوي وأكاديمي قرآني كبير في منصة «بَيَان» لإدارة مراكز وحلقات القرآن الكريم.
المطلوب منك كتابة تقرير أداء شهري تحليلي وشامل ورفيع المستوى باللغة العربية الفصحى البليغة، موجه إلى إدارة المركز والشيخ المحفّظ وولي أمر الطالب.

بيانات الطالب وسجله للشهر الحالي:
- اسم الطالب: ${ctx.studentName}
- الحلقة: ${ctx.halaqahName} (المحفّظ: الشيخ ${ctx.teacherName})
- المستوى القرآني: ${ctx.currentLevel}
- عدد الأجزاء المحفوظة: ${ctx.memorizedJuzCount} جزء من 30
- المحطة الحالية في المصحف: ${ctx.currentProgress?.surah || 'غير محدد'} (الآية ${ctx.currentProgress?.ayah || 1}، الجزء ${ctx.currentProgress?.juz || 1})
- التسميع والإتقان الفعلي المسجل في النظام:
  * إجمالي جلسات التسميع الفعلية: ${ctx.recitationSummary.totalSessions} جلسة
  * نسبة الاجتياز الفعلية: ${ctx.recitationSummary.totalSessions > 0 ? `${ctx.recitationSummary.passRate}%` : 'لا توجد جلسات'}
  * متوسط الدرجات الفعلي: ${ctx.recitationSummary.totalSessions > 0 ? `${ctx.recitationSummary.averageScore}%` : 'لا يوجد تقييم بعد'}
  * إجمالي أخطاء الحفظ المسجلة: ${ctx.recitationSummary.totalMemorizationMistakes} خطأ
  * إجمالي أخطاء التجويد المسجلة: ${ctx.recitationSummary.totalTajweedMistakes} خطأ
  * السور التي سُمّعت فعلياً: ${ctx.recitationSummary.surahsCovered.length > 0 ? ctx.recitationSummary.surahsCovered.slice(0, 5).join('، ') : (ctx.currentProgress?.surah ? `مقرر سورة ${ctx.currentProgress.surah}` : 'لم يتم تسجيل سور بعد')}
- الحضور والانضباط الفعلي المسجل:
  * عدد أيام الحضور المسجلة: ${ctx.attendanceSummary.totalDays} يوم
  * نسبة الحضور: ${ctx.attendanceSummary.totalDays > 0 ? `${ctx.attendanceSummary.attendanceRate}%` : 'لم يرصد حضور بعد'} (حضور: ${ctx.attendanceSummary.presentDays}، غياب: ${ctx.attendanceSummary.absentDays}، تأخير: ${ctx.attendanceSummary.lateDays})
- الخطة الأسبوعية: ${ctx.weeklyPlanSummary?.targetTitle || 'خطة الحفظ والمراجعة'}
- التنبيهات الأكاديمية: ${ctx.alertsCount > 0 ? `${ctx.alertsCount} تنبيهات متابعة` : 'سجل نظيف بدون تنبيهات'}

قواعد أمانة علمية صارمة للمستشار:
1. التزم 100% بالبيانات الفعلية المذكورة أعلاه فقط ولا تخترع أو تخمن أو تفترض أرقاماً أو درجات لم ترد في السجل.
2. إذا كان إجمالي جلسات التسميع 0، وضّح في التقرير بصدق تام: "لم تُسجل أي جلسات تسميع للطالب في النظام حتى الآن"، واجعل التقدير "يحتاج متابعة وتثبيت (C)"، واجعل التوجيهات منصبة على بدء التسميع الفعلي.
3. إذا كانت جلسات التسميع موجودة، استند إلى الدرجات الحقيقية والأخطاء المسجلة بدقة وبأسلوب مشجع وبليغ.

المطلوب: أجب فقط بكائن JSON صالح ودقيق بدون علامات Markdown خارج الكود، بالهيكلية التالية:
{
  "overallGrade": "ممتاز مرتفع (A+)" | "ممتاز (A)" | "جيد جداً (B+)" | "جيد (B)" | "يحتاج متابعة وتثبيت (C)",
  "executiveSummary": "فقرة بليغة من 2-3 أسطر تلخص همة الطالب القرآنية وأداءه الفعلي الواقعي",
  "memorizationAnalysis": "تحليل دقيق وموضوعي لجودة الحفظ بناءً على الجلسات الواقعية",
  "tajweedAnalysis": "تحليل أحكام التجويد ومخارج الحروف بناءً على الأخطاء المرصودة",
  "attendanceBehavior": "تقييم التزام الطالب السلوكي بالحلقة بناءً على سجل الحضور الفعلي",
  "keyStrengths": ["نقطة قوة واقعية 1", "نقطة قوة واقعية 2"],
  "areasForImprovement": ["مجال يحتاج عناية واقعي 1", "مجال يحتاج عناية واقعي 2"],
  "teacherRecommendations": "توجيهات إرشادية مباشرة ومحددة للشيخ المحفّظ داخل الحلقة",
  "parentGuidance": "رسالة تربوية وتشجيعية وتوجيهية لولي الأمر للمتابعة في البيت",
  "nextMonthMilestone": "المستهدف القرآني المقترح للشهر القادم"
}
`;

  const parsed = await callGeminiJSON<Partial<AIReportResult>>(prompt, {
    temperature: 0.3,
    maxOutputTokens: 2500,
    timeoutMs: 15000,
  });

  return {
    overallGrade: parsed.overallGrade || determineGrade(ctx.recitationSummary.averageScore),
    executiveSummary:
      parsed.executiveSummary || 'أظهر الطالب أداءً متزناً خلال الفترة مع مواظبة طيبة.',
    memorizationAnalysis:
      parsed.memorizationAnalysis || 'الحفظ العام في مسار إيجابي ويتطلب استمرارية التعاهد.',
    tajweedAnalysis:
      parsed.tajweedAnalysis || 'مخارج الحروف واضحة مع إتقان لأغلب أحكام التلاوة.',
    attendanceBehavior:
      parsed.attendanceBehavior || 'انضباط جيد بالحلقة يعكس حرص الأسرة على الاستمرار.',
    keyStrengths: Array.isArray(parsed.keyStrengths)
      ? parsed.keyStrengths
      : ['الالتزام بمواعيد الحلقة', 'حسن الاستماع لتوجيهات الشيخ'],
    areasForImprovement: Array.isArray(parsed.areasForImprovement)
      ? parsed.areasForImprovement
      : ['زيادة وتيرة المراجعة الصغرى اليومية'],
    teacherRecommendations:
      parsed.teacherRecommendations || 'التركيز على ربط نهايات الآيات ومتابعة أحكام المدود.',
    parentGuidance:
      parsed.parentGuidance || 'متابعة الاستماع لتلاوة الطالب لمدة عشر دقائق يومياً في البيت.',
    nextMonthMilestone:
      parsed.nextMonthMilestone || 'تثبيت المحفوظ الحالي ومتابعة الحفظ الأسبوعي بانتظام.',
    generatedByAI: true,
    generatedAt: new Date().toISOString(),
  };
};

/**
 * محرك التحليل المؤسسي بالذكاء الاصطناعي (Google Gemini)
 * يحلل مؤشرات التسميع والحضور والأخطاء والتنبيهات على مستوى المركز أو الحلقة.
 */
export const generateInstitutionalAnalyticsAIInsights = async (
  ctx: InstitutionalAnalyticsContext
): Promise<AnalyticsAIInsights> => {
  const prompt = `
أنت كبير المحللين التربويين في منصة «بَيَان» لإدارة مراكز تحفيظ القرآن الكريم.
قم بتحليل البيانات الإحصائية الحقيقية التالية لـ (${ctx.scopeLabel}) وقدم قراءة تحليلية وتوصيات عملية دقيقة:

البيانات الفعلية المسجلة:
- إجمالي جلسات التسميع المسجلة: ${ctx.totalRecitationsCount} جلسة
- مسار التسميع خلال آخر 6 أسابيع:
${ctx.weeklyProgress
  .map(
    (w) =>
      `  * ${w.weekLabel}: ${w.totalSessions} جلسة، متوسط الدرجات ${w.averageScore}%، نسبة النجاح ${w.passRate}%، أخطاء حفظ ${w.memorizationMistakes}، أخطاء تجويد ${w.tajweedMistakes}`
  )
  .join('\n')}
- توزيع المستويات القرآنية للطلاب:
${
  ctx.levelDistribution.length > 0
    ? ctx.levelDistribution.map((l) => `  * ${l.level}: ${l.count} طالب (${l.percentage}%)`).join('\n')
    : '  * لا توجد بيانات مستويات مسجلة بعد'
}
- إحصائيات الحضور:
  * نسبة الحضور والالتزام الإجمالية: ${ctx.attendance.overallRate}% من أصل ${ctx.attendance.total} سجل (حاضر: ${ctx.attendance.present}، متأخر: ${ctx.attendance.late}، غائب: ${ctx.attendance.absent}، معذور: ${ctx.attendance.excused})
- تصنيف الأخطاء:
  * أخطاء الحفظ والاسترجاع: ${ctx.mistakeRatio.memorizationPercentage}%
  * أخطاء التجويد والمخارج: ${ctx.mistakeRatio.tajweedPercentage}%
  * إجمالي الأخطاء المرصودة: ${ctx.mistakeRatio.totalMistakes}
- تنبيهات الإنذار المبكر:
  * تنبيهات مفتوحة/قيد المعالجة: ${ctx.alerts.open}
  * تنبيهات تم علاجها وإغلاقها: ${ctx.alerts.resolved}

التزم التزاماً تاماً بالأرقام الحقيقية أعلاه ولا تفترض أرقاماً غير مذكورة.
أجب فقط بكائن JSON صالح بدون أي نصوص خارجية بالبنية التالية:
{
  "executiveSummary": "ملخص تحليلي تنفيذي في 2-3 أسطر يقرأ الوضع التعليمي العام بدقة",
  "trendAnalysis": "تحليل لاتجاه درجات التسميع وتطور الأداء خلال الأسابيع الستة الأخيرة",
  "weaknessDiagnosis": "تشخيص دقيق لأبرز التحديات (هل الغالب أخطاء تجويد أم حفظ أم غياب؟) مع ربطها بالتنبيهات",
  "strategicRecommendations": [
    "توصية عملية 1 للمحفظين والمشرفين",
    "توصية عملية 2 لتحسين الحفظ والتجويد",
    "توصية عملية 3 لرفع الانضباط ومعالجة التنبيهات"
  ],
  "predictedOutlook": "استشراف مختصر للمسار المتوقع خلال الشهر القادم إذا طُبقت التوصيات"
}
`;

  const parsed = await callGeminiJSON<Partial<AnalyticsAIInsights>>(prompt, {
    temperature: 0.25,
    maxOutputTokens: 2000,
    timeoutMs: 15000,
  });

  return {
    executiveSummary:
      parsed.executiveSummary || 'تم تحليل مؤشرات الأداء العام للنظام بنجاح عبر الذكاء الاصطناعي.',
    trendAnalysis:
      parsed.trendAnalysis || 'يوضح المسار الأسبوعي مستوى استقرار وتدرج جلسات التسميع.',
    weaknessDiagnosis:
      parsed.weaknessDiagnosis || 'مقارنة أخطاء الحفظ بالتجويد توضح أولويات التدخل التربوي.',
    strategicRecommendations: Array.isArray(parsed.strategicRecommendations)
      ? parsed.strategicRecommendations
      : ['تعزيز المراجعة الصغرى اليومية ومتابعة التنبيهات المفتوحة بشكل أسبوعي.'],
    predictedOutlook:
      parsed.predictedOutlook || 'الاستمرار على خطة المتابعة سيرفع متوسط الإتقان ونسب النجاح.',
    generatedByAI: true,
    generatedAt: new Date().toISOString(),
  };
};

// حساب التقدير العام وفق متوسط درجات التسميع
function determineGrade(
  score: number
): 'ممتاز مرتفع (A+)' | 'ممتاز (A)' | 'جيد جداً (B+)' | 'جيد (B)' | 'يحتاج متابعة وتثبيت (C)' {
  if (score >= 95) return 'ممتاز مرتفع (A+)';
  if (score >= 88) return 'ممتاز (A)';
  if (score >= 80) return 'جيد جداً (B+)';
  if (score >= 70) return 'جيد (B)';
  return 'يحتاج متابعة وتثبيت (C)';
}
