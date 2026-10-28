import { QURAN_SURAHS, QuranSurahMeta } from '../constants/quranData.js';
import {
  DayOfWeek,
  DailyTargetStatus,
  TargetPace,
  QuranRangeTarget,
  IDailyPlanTarget,
} from '../types/weeklyPlan.js';

interface AdaptiveGenerationParams {
  weekStartDate: Date;
  targetPace: TargetPace;
  daysToInclude?: DayOfWeek[];
  startSurahNumber?: number;
  startAyahNumber?: number;
  currentLevel?: string;
  memorizedJuzCount?: number;
}

const DEFAULT_STUDY_DAYS: DayOfWeek[] = [
  DayOfWeek.SUNDAY,
  DayOfWeek.MONDAY,
  DayOfWeek.TUESDAY,
  DayOfWeek.WEDNESDAY,
  DayOfWeek.THURSDAY,
];

// Mapping of DayOfWeek to offset from Sunday (Sunday = 0, Monday = 1, etc.)
const DAY_OFFSETS: Record<DayOfWeek, number> = {
  [DayOfWeek.SUNDAY]: 0,
  [DayOfWeek.MONDAY]: 1,
  [DayOfWeek.TUESDAY]: 2,
  [DayOfWeek.WEDNESDAY]: 3,
  [DayOfWeek.THURSDAY]: 4,
  [DayOfWeek.FRIDAY]: 5,
  [DayOfWeek.SATURDAY]: 6,
};

// Approximate ayahs per daily target pace
const PACE_AYAH_CHUNK: Record<TargetPace, number> = {
  [TargetPace.QUARTER_PAGE]: 4,
  [TargetPace.HALF_PAGE]: 8,
  [TargetPace.ONE_PAGE]: 15,
  [TargetPace.TWO_PAGES]: 30,
  [TargetPace.HALF_HIZB]: 60,
  [TargetPace.ONE_HIZB]: 120,
  [TargetPace.CUSTOM]: 10,
};

export const getSurahMeta = (surahNumber: number): QuranSurahMeta => {
  const found = QURAN_SURAHS.find((s) => s.number === surahNumber);
  if (found) return found;
  return {
    number: surahNumber,
    name: `سورة ${surahNumber}`,
    englishName: `Surah ${surahNumber}`,
    totalAyahs: 100,
    juzStart: 1,
  };
};

/**
 * Core Adaptive Plan Generation Engine
 * Takes current progress and target pace, and distributes sequential verses and reviews across the week
 */
export const generateAdaptiveWeeklyTargets = (
  params: AdaptiveGenerationParams
): { dailyTargets: IDailyPlanTarget[]; weekEndDate: Date } => {
  const {
    weekStartDate,
    targetPace,
    daysToInclude = DEFAULT_STUDY_DAYS,
    startSurahNumber = 1,
    startAyahNumber = 1,
    memorizedJuzCount = 0,
  } = params;

  const chunkSize = PACE_AYAH_CHUNK[targetPace] || 15;
  const rawDays = daysToInclude.length > 0 ? daysToInclude : DEFAULT_STUDY_DAYS;
  // Sort days chronologically and remove duplicates
  const activeDays = [...new Set(rawDays)].sort(
    (a, b) => (DAY_OFFSETS[a] ?? 0) - (DAY_OFFSETS[b] ?? 0)
  );

  let currentSurahNum = Math.min(114, Math.max(1, startSurahNumber));
  const initialSurahMeta = getSurahMeta(currentSurahNum);
  let currentAyah = Math.min(initialSurahMeta.totalAyahs, Math.max(1, startAyahNumber));

  const dailyTargets: IDailyPlanTarget[] = [];

  // Determine Sunday as the anchor base date
  const anchorDate = new Date(weekStartDate);
  anchorDate.setUTCHours(0, 0, 0, 0);

  // Compute targets for each active study day
  activeDays.forEach((day, index) => {
    const dayOffset = DAY_OFFSETS[day] ?? index;
    const targetDate = new Date(anchorDate);
    targetDate.setDate(anchorDate.getDate() + dayOffset);

    const surahMeta = getSurahMeta(currentSurahNum);
    const fromAyah = currentAyah;
    let toAyah = fromAyah + chunkSize - 1;

    let newMemorization: QuranRangeTarget;

    if (toAyah >= surahMeta.totalAyahs) {
      toAyah = surahMeta.totalAyahs;
      newMemorization = {
        surahNumber: surahMeta.number,
        surahName: surahMeta.name,
        fromAyah,
        toAyah,
        description: `سورة ${surahMeta.name} (من الآية ${fromAyah} إلى ختام السورة آية ${toAyah})`,
      };

      // Advance to next Surah for next day if not at last Surah
      if (currentSurahNum < 114) {
        currentSurahNum += 1;
        currentAyah = 1;
      } else {
        currentAyah = toAyah;
      }
    } else {
      newMemorization = {
        surahNumber: surahMeta.number,
        surahName: surahMeta.name,
        fromAyah,
        toAyah,
        description: `سورة ${surahMeta.name} (من الآية ${fromAyah} إلى الآية ${toAyah})`,
      };
      currentAyah = toAyah + 1;
    }

    // Adaptive Minor Review: Review the previous slice or previous Surah
    let minorReview: QuranRangeTarget | undefined;
    if (fromAyah > 1) {
      const reviewStart = Math.max(1, fromAyah - chunkSize * 2);
      minorReview = {
        surahNumber: surahMeta.number,
        surahName: surahMeta.name,
        fromAyah: reviewStart,
        toAyah: Math.max(1, fromAyah - 1),
        description: `مراجعة صغرى: سورة ${surahMeta.name} (من ${reviewStart} إلى ${Math.max(1, fromAyah - 1)})`,
      };
    } else if (currentSurahNum > 1) {
      const prevSurah = getSurahMeta(currentSurahNum - 1);
      minorReview = {
        surahNumber: prevSurah.number,
        surahName: prevSurah.name,
        fromAyah: 1,
        toAyah: prevSurah.totalAyahs,
        description: `مراجعة صغرى: سورة ${prevSurah.name} كاملة`,
      };
    }

    // Adaptive Major Review: Rotating review of earlier parts based on student's memorized juz
    let majorReview: QuranRangeTarget | undefined;
    if (memorizedJuzCount >= 1) {
      const reviewJuz = (index % memorizedJuzCount) + 1;
      majorReview = {
        surahNumber: 1,
        surahName: 'تثبيت الأجزاء السابقة',
        fromAyah: 1,
        toAyah: 1,
        description: `تثبيت ومراجعة كبرى: الجزء ${reviewJuz} من المحفوظ القديم`,
      };
    }

    dailyTargets.push({
      dayOfWeek: day,
      date: targetDate,
      newMemorization,
      minorReview,
      majorReview,
      status: DailyTargetStatus.PENDING,
      notes: '',
    });
  });

  // Calculate week end date (e.g. Thursday or Saturday)
  const maxOffset = Math.max(...activeDays.map((d) => DAY_OFFSETS[d]));
  const weekEndDate = new Date(anchorDate);
  weekEndDate.setDate(anchorDate.getDate() + maxOffset);
  weekEndDate.setUTCHours(23, 59, 59, 999);

  return { dailyTargets, weekEndDate };
};
