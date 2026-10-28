import { StudentQuranLevel } from '../types/student.js';
import { envConfig } from '../config/env.js';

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

/**
 * Intelligent Pedagogical Report Generator powered by Google Gemini AI
 */
export const generateStudentAIReport = async (
  context: StudentReportContext
): Promise<AIReportResult> => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    try {
      const aiResponse = await callGeminiForReport(context, apiKey);
      if (aiResponse) return aiResponse;
    } catch (error) {
      console.warn('[Gemini AI Report Error - Falling back to internal engine]:', error);
    }
  }

  // Fallback to internal heuristic diagnostic report engine
  return generateInternalReport(context);
};

/**
 * Call Gemini API with structured prompt
 */
async function callGeminiForReport(
  ctx: StudentReportContext,
  apiKey: string
): Promise<AIReportResult | null> {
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

  const modelsToTry = Array.from(
    new Set([envConfig.geminiModel || 'gemini-3.6-flash', 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-flash-latest'])
  );
  let json: any = null;

  for (const model of modelsToTry) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000); // 8s timeout

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.3,
          },
        }),
        signal: controller.signal,
      });

      if (res.ok) {
        json = await res.json();
        break;
      }
      console.warn(`[Gemini Report] ${model} responded with status: ${res.status}`);
    } catch (err: any) {
      console.warn(`[Gemini Report] ${model} request failed:`, err?.message || err);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  if (!json) return null;

  const rawText: string | undefined = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;

  let cleaned = rawText.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }

  try {
    const parsed = JSON.parse(cleaned);
    return {
      overallGrade: parsed.overallGrade || determineGrade(ctx.recitationSummary.averageScore),
      executiveSummary: parsed.executiveSummary || 'أظهر الطالب أداءً متزناً خلال الفترة مع مواظبة طيبة.',
      memorizationAnalysis: parsed.memorizationAnalysis || 'الحفظ العام في مسار إيجابي ويتطلب استمرارية التعاهد.',
      tajweedAnalysis: parsed.tajweedAnalysis || 'مخارج الحروف واضحة مع إتقان لأغلب أحكام النون الساكنة والتنوين.',
      attendanceBehavior: parsed.attendanceBehavior || 'انضباط جيد بالحلقة يعكس حرص الأسرة على الاستمرار.',
      keyStrengths: Array.isArray(parsed.keyStrengths) ? parsed.keyStrengths : ['الالتزام بمواعيد الحلقة', 'حسن الاستماع لتوجيهات الشيخ'],
      areasForImprovement: Array.isArray(parsed.areasForImprovement) ? parsed.areasForImprovement : ['زيادة وتيرة المراجعة الصغرى اليومية'],
      teacherRecommendations: parsed.teacherRecommendations || 'التركيز على ربط نهايات الآيات ومتابعة أحكام المدود.',
      parentGuidance: parsed.parentGuidance || 'متابعة الاستماع لتلاوة الطالب لمدة عشر دقائق يومياً في البيت.',
      nextMonthMilestone: parsed.nextMonthMilestone || 'تثبيت المحفوظ الحالي ومتابعة الحفظ بمعدل صفحة أسبوعياً.',
      generatedByAI: true,
      generatedAt: new Date().toISOString(),
    };
  } catch (parseErr) {
    console.warn('[Gemini Report] Failed to parse JSON response:', parseErr);
    return null;
  }
}

/**
 * Fallback heuristic report generator
 */
function generateInternalReport(ctx: StudentReportContext): AIReportResult {
  if (ctx.recitationSummary.totalSessions === 0) {
    return {
      overallGrade: 'يحتاج متابعة وتثبيت (C)',
      executiveSummary: `الطالب ${ctx.studentName} مسجل في حلقة «${ctx.halaqahName}»، ولا توجد له أي جلسات تسميع مسجلة في النظام حتى الآن. يُرجى من الشيخ المحفّظ البدء في رصد التسميع والتقييم لمتابعة مستواه بدقة.`,
      memorizationAnalysis: 'لم يتم رصد جلسات تسميع لتحديد جودة الحفظ الحالية.',
      tajweedAnalysis: 'في انتظار تسجيل جلسات التلاوة لتقييم أحكام التجويد ومخارج الحروف.',
      attendanceBehavior: ctx.attendanceSummary.totalDays > 0
        ? `نسبة الحضور المسجلة هي ${ctx.attendanceSummary.attendanceRate}%.`
        : 'لم يتم رصد حضور للطالب حتى الآن.',
      keyStrengths: ['الانضمام للحلقة القرآنية والرغبة في تعاهد كتاب الله'],
      areasForImprovement: ['البدء المنتظم في التسميع اليومي وتوثيق الحفظ'],
      teacherRecommendations: 'المسارعة في جدولة جلسة التسميع الأولى لتحديد المستوى بدقة.',
      parentGuidance: 'التواصل مع شيخ الحلقة لبدء المتابعة وتأكيد جدول الحفظ.',
      nextMonthMilestone: 'إتمام أول جلسة تسميع وتوثيقها في المنصة.',
      generatedByAI: false,
      generatedAt: new Date().toISOString(),
    };
  }

  const avg = ctx.recitationSummary.averageScore;
  const grade = determineGrade(avg);
  const attRate = ctx.attendanceSummary.attendanceRate;

  const strengths: string[] = [];
  const improvements: string[] = [];

  if (attRate >= 90) strengths.push('انضباط استثنائي ومواظبة عالية على حضور الحلقة بنسبة تفوق 90%');
  if (avg >= 85) strengths.push('جودة حفظ متقنة وانخفاض ملحوظ في معدل أخطاء الاسترجاع');
  if (ctx.recitationSummary.totalTajweedMistakes <= 3) strengths.push('إتقان طيب لمخارج الحروف والأحكام التجويدية الأساسية');
  if (strengths.length === 0) strengths.push('الرغبة الصادقة والهمة الطيبة في مواصلة التلاوة');

  if (ctx.recitationSummary.totalMemorizationMistakes > 5) improvements.push('تكثيف المراجعة التراكمية لتلافي التردد في بدايات الآيات');
  if (ctx.recitationSummary.totalTajweedMistakes > 5) improvements.push('التركيز على ضبط مقادير المدود وأحكام الإخفاء الشفوي والغنن');
  if (attRate < 80) improvements.push('الحرص على عدم تفويت أيام الحلقة لضمان تسلسل الحفظ الذهني');
  if (improvements.length === 0) improvements.push('مواصلة الورد اليومي بنفس وتيرة الإتقان الحالية');

  return {
    overallGrade: grade,
    executiveSummary: `أظهر الطالب ${ctx.studentName} في حلقة «${ctx.halaqahName}» أداءً طيباً خلال هذا الشهر بمتوسط تقييم ${avg}% ونسبة حضور بلغت ${attRate}%، مما يعكس حرصاً مباركاً على الاستفادة من وقت الحلقة ومتابعة شيخه.`,
    memorizationAnalysis: avg >= 85
      ? 'يتمتع الطالب بقدرة طيبة على الاسترجاع المتقن والترتيل المتزن، مع انضباط عالٍ في تسلسل الآيات المحفوظة.'
      : 'يحتاج الطالب إلى مضاعفة التكرار الصوتي قبل الجلسة للتأكد من رسوخ الألفاظ وحفظ بدايات ونهايات الآيات.',
    tajweedAnalysis: ctx.recitationSummary.totalTajweedMistakes <= 4
      ? 'مخارج الحروف سليمة، مع إتقان واضح لأحكام النون والميم المشددتين وأحكام القلقلة.'
      : 'يُوصى بالتركيز على إعطاء الغنن حقها وضبط زمن المدود الطبيعية والفرعية بالتطبيق العملي.',
    attendanceBehavior: attRate >= 85
      ? 'حضور منتظم ومثالي يتيح للشيخ التسميع بتركيز وتصحيح التلاوة أولاً بأول.'
      : 'لوحظ بعض الغياب أو التأخير المؤثر على انتظام الحفظ؛ يُرجى تعزيز المواظبة لضمان عدم تراكم الورد.',
    keyStrengths: strengths,
    areasForImprovement: improvements,
    teacherRecommendations: 'متابعة التسميع بأسلوب الحدر الهادئ، وتكليف الطالب بمراجعة الجزء السابق مع زميل متقن في الحلقة.',
    parentGuidance: 'تخصيص ربع ساعة بعد صلاة العصر أو المغرب يومياً للاستماع لقراءة الطالب وتشجيعه بمكافآت معنوية.',
    nextMonthMilestone: `تثبيت ${ctx.memorizedJuzCount} أجزاء والانطلاق في الورد القادم بإذن الله تعالى.`,
    generatedByAI: false,
    generatedAt: new Date().toISOString(),
  };
}

function determineGrade(
  score: number
): 'ممتاز مرتفع (A+)' | 'ممتاز (A)' | 'جيد جداً (B+)' | 'جيد (B)' | 'يحتاج متابعة وتثبيت (C)' {
  if (score >= 95) return 'ممتاز مرتفع (A+)';
  if (score >= 88) return 'ممتاز (A)';
  if (score >= 80) return 'جيد جداً (B+)';
  if (score >= 70) return 'جيد (B)';
  return 'يحتاج متابعة وتثبيت (C)';
}
