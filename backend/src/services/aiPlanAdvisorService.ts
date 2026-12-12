import {
  AIPlanAdvice,
  DailyTargetStatus,
  DayOfWeek,
  IDailyPlanTarget,
  QuranRangeTarget,
  TargetPace,
} from '../types/weeklyPlan.js';
import { QURAN_SURAHS, getSurahByNameOrNumber } from '../constants/quranData.js';
import { AIServiceUnavailableError, callGeminiJSON } from './geminiClient.js';

// أيام الدراسة الافتراضية من الأحد إلى الخميس
const DEFAULT_STUDY_DAYS: DayOfWeek[] = [
  DayOfWeek.SUNDAY,
  DayOfWeek.MONDAY,
  DayOfWeek.TUESDAY,
  DayOfWeek.WEDNESDAY,
  DayOfWeek.THURSDAY,
];

// إزاحة كل يوم مقارنة ببداية الأسبوع (الأحد = 0) لحساب التواريخ بدقة
const DAY_OFFSETS: Record<DayOfWeek, number> = {
  [DayOfWeek.SUNDAY]: 0,
  [DayOfWeek.MONDAY]: 1,
  [DayOfWeek.TUESDAY]: 2,
  [DayOfWeek.WEDNESDAY]: 3,
  [DayOfWeek.THURSDAY]: 4,
  [DayOfWeek.FRIDAY]: 5,
  [DayOfWeek.SATURDAY]: 6,
};

export interface StudentContextForAI {
  studentName: string;
  currentLevel: string;
  memorizedJuzCount: number;
  currentSurah?: string;
  currentAyah?: number;
  startSurahNumber?: number;
  startAyahNumber?: number;
  startSurahName?: string;
  weekStartDate: Date;
  daysToInclude?: DayOfWeek[];
  requestedPace?: TargetPace;
  recentSessions: Array<{
    score: number;
    memorizationMistakes: number;
    tajweedMistakes: number;
    passed: boolean;
    sessionType: string;
  }>;
  attendanceRate: number;
}

export interface AIGeneratedPlanResult {
  advice: AIPlanAdvice;
  dailyTargets: IDailyPlanTarget[];
  weekEndDate: Date;
}

interface RawGeminiPlanResponse {
  learningVelocity: 'HIGH' | 'STEADY' | 'STRUGGLING';
  recommendedPace: TargetPace;
  primaryFocus: string;
  pedagogicalAdvice: string;
  parentAdvice: string;
  dailyTargets: Array<{
    dayOfWeek: DayOfWeek;
    newMemorization?: {
      surahNumber: number;
      surahName?: string;
      fromAyah: number;
      toAyah: number;
      description?: string;
    };
    minorReview?: {
      surahNumber: number;
      surahName?: string;
      fromAyah: number;
      toAyah: number;
      description?: string;
    } | null;
    majorReview?: {
      surahNumber: number;
      surahName?: string;
      fromAyah: number;
      toAyah: number;
      description?: string;
    } | null;
    notes?: string;
  }>;
}

/**
 * تنسيق وضبط نطاق الآيات القادم من الذكاء الاصطناعي مقابل بيانات المصحف المعتمدة
 * لضمان عدم تجاوز عدد آيات أي سورة أو كتابة اسم سورة غير دقيق.
 */
function sanitizeQuranRange(
  rawRange: any,
  prefix?: string
): QuranRangeTarget | undefined {
  if (!rawRange || typeof rawRange !== 'object') return undefined;

  const meta =
    getSurahByNameOrNumber(rawRange.surahNumber) ||
    getSurahByNameOrNumber(rawRange.surahName);

  if (!meta) return undefined;

  const fromAyah = Math.min(
    meta.totalAyahs,
    Math.max(1, Math.round(Number(rawRange.fromAyah) || 1))
  );
  const toAyah = Math.min(
    meta.totalAyahs,
    Math.max(fromAyah, Math.round(Number(rawRange.toAyah) || fromAyah))
  );

  const rangeText =
    fromAyah === 1 && toAyah === meta.totalAyahs
      ? `سورة ${meta.name} كاملة (1 - ${toAyah})`
      : `سورة ${meta.name} (من الآية ${fromAyah} إلى الآية ${toAyah})`;

  return {
    surahNumber: meta.number,
    surahName: meta.name,
    fromAyah,
    toAyah,
    description:
      typeof rawRange.description === 'string' && rawRange.description.trim().length > 3
        ? rawRange.description.trim()
        : prefix
          ? `${prefix}: ${rangeText}`
          : rangeText,
  };
}

/**
 * تجهيز مرجع السور القريبة من نقطة بداية الطالب لتزويد نموذج Gemini بأرقام الآيات الدقيقة
 */
function buildSurahReferenceContext(startSurahNumber: number): string {
  const startIdx = Math.max(
    0,
    QURAN_SURAHS.findIndex((s) => s.number === startSurahNumber)
  );
  const prevIdx = Math.max(0, startIdx - 2);
  const endIdx = Math.min(QURAN_SURAHS.length, startIdx + 8);

  return QURAN_SURAHS.slice(prevIdx, endIdx)
    .map((s) => `رقم ${s.number}: سورة ${s.name} (إجمالي الآيات: ${s.totalAyahs}، تبدأ بالجزء ${s.juzStart})`)
    .join('\n');
}

/**
 * المستشار التربوي الذكي لتوليد الخطط الأسبوعية بالكامل عبر Google Gemini AI
 * يتطلب اتصالاً حياً بالإنترنت وواجهة Gemini؛ ويرفض إنشاء خطط وهمية عند انقطاع الشبكة.
 */
export const consultAIForWeeklyPlan = async (
  context: StudentContextForAI
): Promise<AIGeneratedPlanResult> => {
  const rawDays =
    context.daysToInclude && context.daysToInclude.length > 0
      ? context.daysToInclude
      : DEFAULT_STUDY_DAYS;

  // ترتيب أيام الدراسة زمنياً مع إزالة التكرار
  const activeDays = [...new Set(rawDays)].sort(
    (a, b) => (DAY_OFFSETS[a] ?? 0) - (DAY_OFFSETS[b] ?? 0)
  );

  const startSurahNum = Math.min(114, Math.max(1, context.startSurahNumber || 1));
  const startSurahMeta = getSurahByNameOrNumber(startSurahNum) || QURAN_SURAHS[0];
  const startAyah = Math.min(
    startSurahMeta.totalAyahs,
    Math.max(1, context.startAyahNumber || context.currentAyah || 1)
  );
  const targetSurahLabel = context.startSurahName || `سورة ${startSurahMeta.name}`;

  const surahReference = buildSurahReferenceContext(startSurahNum);
  const validPaceValues = Object.values(TargetPace).join(' | ');

  const prompt = `
أنت خبير ومخطط تربوي متخصص في مناهج تحفيظ القرآن الكريم في «منصة بَيَان».
المطلوب منك تحليل السجل الأكاديمي للطالب وإنشاء خطة الحفظ والمراجعة الأسبوعية التكيفية كاملةً (التشخيص + جدول الأوراد اليومية).

بيانات الطالب:
- اسم الطالب: ${context.studentName}
- المستوى القرآني: ${context.currentLevel}
- عدد الأجزاء المحفوظة: ${context.memorizedJuzCount} جزء
- السورة المحددة للانطلاق: ${targetSurahLabel} (رقم السورة: ${startSurahMeta.number}، إجمالي آياتها: ${startSurahMeta.totalAyahs} آية)
- آية البداية المحددة: الآية ${startAyah}
- نسبة الحضور والالتزام: ${context.attendanceRate}%
${context.requestedPace ? `- الوتيرة المطلوبة من الشيخ المحفّظ: ${context.requestedPace} (التزم بها في توزيع الآيات)` : '- الوتيرة: اختر الوتيرة الأنسب بناءً على مستوى الطالب وأدائه'}
- أيام الدراسة المطلوب التخطيط لها بالترتيب: ${activeDays.join(', ')}
- آخر جلسات التسميع:
${
  context.recentSessions.length > 0
    ? context.recentSessions
        .map(
          (s, i) =>
            `  جلسة ${i + 1}: الدرجة ${s.score}%، أخطاء حفظ: ${s.memorizationMistakes}، أخطاء تجويد: ${s.tajweedMistakes}، اجتاز: ${s.passed ? 'نعم' : 'لا'}`
        )
        .join('\n')
    : '  (طالب جديد لم تُسجل له جلسات تسميع سابقة بعد)'
}

مرجع أعداد آيات السور القريبة للالتزام التام به وعدم تجاوز حدود الآيات:
${surahReference}

إرشادات التخطيط الدقيق:
1. وزّع آيات الحفظ الجديد (newMemorization) بالتسلسل اليومي بدءاً من سورة ${startSurahMeta.name} آية ${startAyah}، وإذا اكتملت السورة انتقل تلقائياً للآية 1 من السورة التالية.
2. حدد لكل يوم مراجعة صغرى (minorReview) متناسبة مع ما حُفظ حديثاً، ومراجعة كبرى (majorReview) إذا كان لدى الطالب أجزاء محفوظة سابقة (${context.memorizedJuzCount} أجزاء) وإلا اجعل majorReview تساوي null.
3. احرص على أن يكون عدد الآيات متوازناً مع الوتيرة الموصى بها (ربع صفحة ≈ 4 آيات، نصف صفحة ≈ 7-9 آيات، صفحة ≈ 12-18 آية، صفحتان ≈ 25-35 آية) ومع مراعاة قصر أو طول آيات السورة.
4. أجب فقط بكائن JSON صالح دون أي نصوص إضافية أو علامات Markdown، بالبنية التالية تماماً:
{
  "learningVelocity": "HIGH" | "STEADY" | "STRUGGLING",
  "recommendedPace": "${validPaceValues}",
  "primaryFocus": "عبارة موجزة للتركيز الأساسي هذا الأسبوع مع ذكر ${targetSurahLabel}",
  "pedagogicalAdvice": "نصيحة تربوية وتوجيهية موجهة للشيخ المحفّظ (2-3 أسطر بالعربية الفصحى)",
  "parentAdvice": "رسالة متابعة وتشجيع مختصرة لولي الأمر في المنزل",
  "dailyTargets": [
    {
      "dayOfWeek": "أحد أيام القائمة: ${activeDays.join(' | ')}",
      "newMemorization": {
        "surahNumber": 78,
        "surahName": "النبأ",
        "fromAyah": 1,
        "toAyah": 15,
        "description": "سورة النبأ (من الآية 1 إلى الآية 15)"
      },
      "minorReview": {
        "surahNumber": 79,
        "surahName": "النازعات",
        "fromAyah": 1,
        "toAyah": 20,
        "description": "مراجعة صغرى: سورة النازعات (من 1 إلى 20)"
      },
      "majorReview": null,
      "notes": "ملاحظة أو توجيه مختصر لهذا اليوم"
    }
  ]
}
`;

  const parsed = await callGeminiJSON<RawGeminiPlanResponse>(prompt, {
    temperature: 0.2,
    maxOutputTokens: 3500,
    timeoutMs: 18000,
  });

  if (!parsed || !Array.isArray(parsed.dailyTargets) || parsed.dailyTargets.length === 0) {
    throw new AIServiceUnavailableError(
      'لم يتمكن محرك الذكاء الاصطناعي من إرجاع جدول أوراد مكتمل. يرجى المحاولة مرة أخرى.'
    );
  }

  // ضبط تاريخ بداية الأسبوع عند منتصف الليل UTC
  const anchorDate = new Date(context.weekStartDate);
  anchorDate.setUTCHours(0, 0, 0, 0);

  // ربط كل يوم دراسي مطلوب بالهدف اليومي الذي أنشأه الذكاء الاصطناعي مع التحقق من حدود الآيات
  const dailyTargets: IDailyPlanTarget[] = activeDays.map((day, index) => {
    const rawTarget =
      parsed.dailyTargets.find((t) => t.dayOfWeek === day) || parsed.dailyTargets[index];

    if (!rawTarget || !rawTarget.newMemorization) {
      throw new AIServiceUnavailableError(
        'استجابة الذكاء الاصطناعي غير مكتملة لبعض أيام الخطة. يرجى إعادة التوليد.'
      );
    }

    const newMemorization = sanitizeQuranRange(rawTarget.newMemorization);
    if (!newMemorization) {
      throw new AIServiceUnavailableError(
        'ورد الحفظ الجديد المولّد بالذكاء الاصطناعي يحتوي على سورة غير صالحة. يرجى إعادة المحاولة.'
      );
    }

    const minorReview = sanitizeQuranRange(rawTarget.minorReview, 'مراجعة صغرى');
    const majorReview = sanitizeQuranRange(rawTarget.majorReview, 'تثبيت ومراجعة كبرى');

    const dayOffset = DAY_OFFSETS[day] ?? index;
    const targetDate = new Date(anchorDate);
    targetDate.setDate(anchorDate.getDate() + dayOffset);

    return {
      dayOfWeek: day,
      date: targetDate,
      newMemorization,
      minorReview,
      majorReview,
      status: DailyTargetStatus.PENDING,
      notes: typeof rawTarget.notes === 'string' ? rawTarget.notes.trim() : '',
    };
  });

  const maxOffset = Math.max(...activeDays.map((d) => DAY_OFFSETS[d] ?? 0));
  const weekEndDate = new Date(anchorDate);
  weekEndDate.setDate(anchorDate.getDate() + maxOffset);
  weekEndDate.setUTCHours(23, 59, 59, 999);

  const recommendedPace = Object.values(TargetPace).includes(parsed.recommendedPace)
    ? parsed.recommendedPace
    : context.requestedPace || TargetPace.ONE_PAGE;

  const learningVelocity = ['HIGH', 'STEADY', 'STRUGGLING'].includes(parsed.learningVelocity)
    ? parsed.learningVelocity
    : 'STEADY';

  console.log(
    `[نجاح Gemini AI]: تم إنشاء خطة أسبوعية ذكية كاملة لـ ${context.studentName} بسرعة تعلم '${learningVelocity}'`
  );

  return {
    advice: {
      learningVelocity,
      primaryFocus: parsed.primaryFocus || `تثبيت وحفظ ${targetSurahLabel} بتدرج متوازن`,
      recommendedPace,
      pedagogicalAdvice:
        parsed.pedagogicalAdvice || 'متابعة التسميع اليومي مع التركيز على تثبيت أواخر الآيات.',
      parentAdvice:
        parsed.parentAdvice || 'تشجيع الطالب ومتابعة تلاوة ورده اليومي في المنزل.',
      generatedByAI: true,
    },
    dailyTargets,
    weekEndDate,
  };
};
