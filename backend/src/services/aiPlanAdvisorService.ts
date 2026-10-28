import { AIPlanAdvice, TargetPace } from '../types/weeklyPlan.js';
import { envConfig } from '../config/env.js';

interface StudentContextForAI {
  studentName: string;
  currentLevel: string;
  memorizedJuzCount: number;
  currentSurah?: string;
  currentAyah?: number;
  startSurahName?: string;
  recentSessions: Array<{
    score: number;
    memorizationMistakes: number;
    tajweedMistakes: number;
    passed: boolean;
    sessionType: string;
  }>;
  attendanceRate: number;
  currentPace?: TargetPace;
}

/**
 * Intelligent AI Pedagogical Plan Advisor
 * Connects to Google Gemini 1.5 if GEMINI_API_KEY is available,
 * or runs an internal pedagogical diagnostic engine.
 */
export const consultAIForWeeklyPlan = async (
  context: StudentContextForAI
): Promise<AIPlanAdvice> => {
  const geminiApiKey = process.env.GEMINI_API_KEY;

  if (geminiApiKey) {
    try {
      const response = await callGeminiAPI(context, geminiApiKey);
      if (response) return response;
    } catch (err) {
      console.warn('[Gemini AI Plan Fallback]:', err);
    }
  }

  // Fallback to internal heuristic pedagogical diagnostic engine
  return generateInternalPedagogicalAdvice(context);
};

/**
 * Direct Google Gemini API caller
 */
async function callGeminiAPI(
  context: StudentContextForAI,
  apiKey: string
): Promise<AIPlanAdvice | null> {
  const targetSurah = context.startSurahName || context.currentSurah || 'السورة المحددة';
  const prompt = `
أنت خبير ومستشار تربوي متخصص في مراكز تحفيظ القرآن الكريم («منصة بَيَان»).
المطلوب منك تحليل السجل الأكاديمي للطالب التالي واقتراح خطة الحفظ الأسبوعية التكيفية الأنسب له:

بيانات الطالب:
- اسم الطالب: ${context.studentName}
- المستوى القرآني: ${context.currentLevel}
- عدد الأجزاء المحفوظة: ${context.memorizedJuzCount} جزء
- المحطة الحالية للحفظ: ${context.currentSurah || targetSurah} (الآية ${context.currentAyah || 1})
- السورة المحددة كنقطة انطلاق لهذا الأسبوع: ${targetSurah} (آية ${context.currentAyah || 1})
- نسبة الحضور والالتزام: ${context.attendanceRate}%
- آخر جلسات تسميع:
${context.recentSessions.length > 0 ? context.recentSessions
  .map(
    (s, i) =>
      `  جلسة ${i + 1}: درجة ${s.score}%، أخطاء حفظ: ${s.memorizationMistakes}، أخطاء تجويد: ${s.tajweedMistakes}، اجتاز: ${s.passed ? 'نعم' : 'لا'}`
  )
  .join('\n') : '  (طالب جديد لم يسجل جلسات تسميع سابقة بعد)'}

المطلوب: أجب فقط بكائن JSON صالح بالبنية التالية دون أي نصوص إضافية:
{
  "learningVelocity": "HIGH" | "STEADY" | "STRUGGLING",
  "recommendedPace": "QUARTER_PAGE" | "HALF_PAGE" | "ONE_PAGE" | "TWO_PAGES" | "HALF_HIZB" | "ONE_HIZB",
  "primaryFocus": "عبارة موجزة توضح التركيز الأساسي لهذا الأسبوع مع ذكر ${targetSurah}",
  "pedagogicalAdvice": "نصيحة تربوية وتوجيهية موجهة للشيخ المحفّظ داخل الحلقة لتسديد مسار الطالب في حفظ ${targetSurah} (2-3 أسطر باللغة العربية الفصحى)",
  "parentAdvice": "رسالة تحفيزية وتوجيهية مختصرة لولي الأمر للمتابعة والتشجيع في المنزل"
}
`;

  const modelsToTry = Array.from(
    new Set([envConfig.geminiModel || 'gemini-3.6-flash', 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-flash-latest'])
  );
  let json: any = null;

  for (const model of modelsToTry) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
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
            temperature: 0.2,
          },
        }),
        signal: controller.signal,
      });

      if (res.ok) {
        json = await res.json();
        break;
      }
    } catch {
      continue;
    } finally {
      clearTimeout(timeout);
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

  const parsed = JSON.parse(cleaned);
  console.log(`[Gemini AI Success]: Diagnosed learning velocity '${parsed.learningVelocity}' for student: ${context.studentName}`);

  return {
    learningVelocity: parsed.learningVelocity || 'STEADY',
    primaryFocus: parsed.primaryFocus || 'تثبيت المحفوظ مع التقدم المتوازن',
    recommendedPace: parsed.recommendedPace || TargetPace.ONE_PAGE,
    pedagogicalAdvice: parsed.pedagogicalAdvice || '',
    parentAdvice: parsed.parentAdvice || '',
    generatedByAI: true,
  };
}

/**
 * Heuristic Pedagogical Rule Engine
 * Ensures 100% reliable pedagogical intelligence even without an external API key
 */
function generateInternalPedagogicalAdvice(
  context: StudentContextForAI
): AIPlanAdvice {
  const sessions = context.recentSessions;
  const avgScore =
    sessions.length > 0
      ? Math.round(sessions.reduce((acc, s) => acc + s.score, 0) / sessions.length)
      : 85;

  const totalMemMistakes = sessions.reduce((acc, s) => acc + s.memorizationMistakes, 0);
  const totalTajweedMistakes = sessions.reduce((acc, s) => acc + s.tajweedMistakes, 0);
  const failedCount = sessions.filter((s) => !s.passed).length;

  const surahLabel = context.startSurahName || context.currentSurah || 'المقرر المحدد';

  let velocity: 'HIGH' | 'STEADY' | 'STRUGGLING' = 'STEADY';
  let recommendedPace: TargetPace = TargetPace.ONE_PAGE;
  let primaryFocus = `إتقان ${surahLabel} بتدرج متوازن مع مراجعة تثبيتية`;
  let pedagogicalAdvice = '';
  let parentAdvice = '';

  if (avgScore >= 95 && failedCount === 0 && context.attendanceRate >= 90) {
    velocity = 'HIGH';
    recommendedPace = TargetPace.TWO_PAGES;
    primaryFocus = `تكثيف إنجاز ${surahLabel} ورفع وتيرة الحفظ`;
    pedagogicalAdvice = `الطالب ${context.studentName} يُظهر استيعاباً فائقاً وإتقاناً في ضبط ${surahLabel} وتجويدها (متوسط ${avgScore}%). نوصي برفع الوتيرة إلى صفحتين ومكافأته معنوياً في الحلقة لتعزيز شعلة التميز.`;
    parentAdvice = `ما شاء الله تبارك الله، ابنكم متفوق ومتميز جداً في حلقته القرآنية أثناء تسميع ${surahLabel}. استمروا في تشجيعه وإشعاره بالفخر بما يُنجز.`;
  } else if (avgScore < 75 || failedCount >= 2 || totalMemMistakes > totalTajweedMistakes * 2) {
    velocity = 'STRUGGLING';
    recommendedPace = TargetPace.HALF_PAGE;
    primaryFocus = `تثبيت ${surahLabel} وتدارك التعثر وتكثيف المراجعة`;
    pedagogicalAdvice = `يُلاحظ تكرار التردد في ضبط أواخر آيات ${surahLabel} (متوسط ${avgScore}%). نوصي بخفض وتيرة الحفظ الجديد إلى نصف وجه لتخفيف الضغط، وتخصيص ربع ساعة إضافية للمراجعة الثنائية مع زميل متميز.`;
    parentAdvice = `يرجى مساعدة الطالب في المنزل عبر الاستماع لورده اليومي من ${surahLabel} لمدة 10 دقائق بعد صلاة العصر، وحثه على التكرار دون توبيخ أو مقارنة بالآخرين.`;
  } else if (totalTajweedMistakes > totalMemMistakes) {
    velocity = 'STEADY';
    recommendedPace = TargetPace.ONE_PAGE;
    primaryFocus = `التركيز على أحكام التجويد ومخارج الحروف في ${surahLabel}`;
    pedagogicalAdvice = `حفظ الطالب لـ ${surahLabel} جيد ومتصل، لكن يُلحظ تساهل في تطبيق أحكام المدود والغدد. نوصي باستماع الطالب لتلاوة الشيخ الحصري أو المنشاوي المرتل لنفس السورة قبل التسميع المباشر.`;
    parentAdvice = `الابن يحفظ باجتهاد في ${surahLabel}، ومطلوب في البيت تشغيل المصحف المرتل برواية حفص بصوت واضح أثناء مراجعته لتثبيت النطق الصحيح.`;
  } else {
    velocity = 'STEADY';
    recommendedPace = TargetPace.ONE_PAGE;
    primaryFocus = `تدرج مستقر ومتوازن في حفظ ${surahLabel} مع مراجعة القديم`;
    pedagogicalAdvice = `أداء الطالب منتظم ومستقر في حلقة التحفيظ. استمر على وتيرة الوجه الواحد يومياً في ${surahLabel} مع الحرص على ربط أول الوجه بآخره قبل الانتقال لما بعده.`;
    parentAdvice = `جهودكم مع الابن مباركة، الاستمرار على هذا النمط من الحضور ومتابعة حفظ ${surahLabel} سيمكنه من إتمام ورده الأسبوعي بإتقان.`;
  }

  return {
    learningVelocity: velocity,
    primaryFocus,
    recommendedPace,
    pedagogicalAdvice,
    parentAdvice,
    generatedByAI: false,
  };
}
