'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  TargetPace,
  DayOfWeek,
  TARGET_PACE_LABELS,
  DAY_OF_WEEK_LABELS,
  WeeklyPlanItem,
  IDailyPlanTarget,
  AIPlanAdvice,
} from '../types/plan.types';
import { planService } from '../services/plan.service';
import { QURAN_SURAHS, formatStudentQuranLevel, formatMemorizedCount } from '@/shared';
import {
  Sparkles,
  Calendar,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Sliders,
  Bot,
  Brain,
  MessageSquareQuote,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  RotateCcw,
} from 'lucide-react';

export interface StudentOption {
  id: string;
  name: string;
  halaqahId?: string;
  halaqahName?: string;
  currentLevel?: string;
  currentProgress?: any;
}

interface AdaptivePlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentsList: StudentOption[];
  preselectedStudent?: StudentOption | null;
  onSuccess: (plan: WeeklyPlanItem) => void;
}

const resolveSurahNumber = (surahIdentifier?: string | number): number => {
  if (!surahIdentifier) return 78;
  if (typeof surahIdentifier === 'number') return surahIdentifier;
  const clean = surahIdentifier.replace(/^(سورة\s*)/, '').trim();
  const found = QURAN_SURAHS.find((s) => s.name === clean || s.name === surahIdentifier);
  return found ? found.number : 78;
};

const DEFAULT_DAYS: DayOfWeek[] = [
  DayOfWeek.SUNDAY,
  DayOfWeek.MONDAY,
  DayOfWeek.TUESDAY,
  DayOfWeek.WEDNESDAY,
  DayOfWeek.THURSDAY,
];

export const AdaptivePlanModal: React.FC<AdaptivePlanModalProps> = ({
  isOpen,
  onClose,
  studentsList,
  preselectedStudent,
  onSuccess,
}) => {
  // Form State
  const [selectedStudentId, setSelectedStudentId] = useState<string>(() => {
    return preselectedStudent?.id || (studentsList.length > 0 ? studentsList[0].id : '');
  });

  const [weekStartDate, setWeekStartDate] = useState<string>(() => {
    const today = new Date();
    const day = today.getDay(); // 0 is Sunday
    today.setDate(today.getDate() - day);
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  });

  const initialStudent = preselectedStudent || (studentsList.length > 0 ? studentsList[0] : null);
  const initialSurahNum = initialStudent?.currentProgress?.surah
    ? resolveSurahNumber(initialStudent.currentProgress.surah)
    : (initialStudent?.currentLevel === 'TALQEEN_BEGINNER' || initialStudent?.currentLevel === 'JUZ_AMMA_TABARAK' ? 78 : 1);
  const initialAyahNum = Number(initialStudent?.currentProgress?.ayah) || 1;

  const [targetPace, setTargetPace] = useState<TargetPace>(TargetPace.ONE_PAGE);
  const [startSurahNumber, setStartSurahNumber] = useState<number>(initialSurahNum);
  const [startAyahNumber, setStartAyahNumber] = useState<number>(initialAyahNum);
  const [selectedDays, setSelectedDays] = useState<DayOfWeek[]>(DEFAULT_DAYS);
  const [notes, setNotes] = useState<string>('');

  // AI & Generation State
  const [previewTargets, setPreviewTargets] = useState<IDailyPlanTarget[] | null>(null);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [aiAdvice, setAiAdvice] = useState<AIPlanAdvice | null>(null);
  const [studentMeta, setStudentMeta] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Fine-tuning collapsible toggle
  const [isFineTuningOpen, setIsFineTuningOpen] = useState<boolean>(false);

  // Sync selected student when preselectedStudent or studentsList changes
  useEffect(() => {
    if (preselectedStudent?.id) {
      setSelectedStudentId(preselectedStudent.id);
    } else if (studentsList.length > 0) {
      if (!studentsList.some((s) => s.id === selectedStudentId)) {
        setSelectedStudentId(studentsList[0].id);
      }
    } else {
      setSelectedStudentId('');
    }
  }, [preselectedStudent, studentsList]);

  // Synchronize starting Surah and Ayah whenever selected student changes
  useEffect(() => {
    const student =
      studentsList.find((s) => s.id === selectedStudentId) || preselectedStudent;
    if (student) {
      let resolvedS = 1;
      if (student.currentProgress?.surah) {
        resolvedS = resolveSurahNumber(student.currentProgress.surah);
      } else if (
        student.currentLevel === 'TALQEEN_BEGINNER' ||
        student.currentLevel === 'JUZ_AMMA_TABARAK'
      ) {
        resolvedS = 78; // سورة النبأ
      }
      const resolvedA = Number(student.currentProgress?.ayah) || 1;
      setStartSurahNumber(resolvedS);
      setStartAyahNumber(resolvedA);
    }
  }, [selectedStudentId, studentsList, preselectedStudent]);

  // Autonomous AI Generation Handler
  const generatePlanWithAI = useCallback(
    async (
      studentIdToUse: string,
      overridePace?: TargetPace,
      overrideSurah?: number,
      overrideAyah?: number
    ) => {
      if (!studentIdToUse) return;
      setError(null);
      setIsAiLoading(true);

      const surahToUse = overrideSurah !== undefined ? overrideSurah : startSurahNumber;
      const ayahToUse = overrideAyah !== undefined ? overrideAyah : startAyahNumber;

      try {
        const res: any = await planService.consultAIPlanRecommendation({
          studentId: studentIdToUse,
          weekStartDate,
          daysToInclude: selectedDays,
          startSurahNumber: surahToUse,
          startAyahNumber: ayahToUse,
          saveImmediately: false,
        });

        const planData = res?.dailyTargets ? res : (res?.data || res);

        if (planData?.aiAdvice) {
          setAiAdvice(planData.aiAdvice);
          const pace = overridePace || planData.aiAdvice.recommendedPace || TargetPace.ONE_PAGE;
          setTargetPace(pace);
          if (planData.aiAdvice.pedagogicalAdvice) {
            setNotes(planData.aiAdvice.pedagogicalAdvice);
          }
        }

        if (planData?.studentInfo) {
          setStudentMeta(planData.studentInfo);
        }

        if (Array.isArray(planData?.dailyTargets) && planData.dailyTargets.length > 0) {
          setPreviewTargets(planData.dailyTargets);
        }
      } catch (err: any) {
        console.error('Failed to generate AI plan:', err);
        setError(
          err.response?.data?.message || err.message || 'فشل في تشخيص الطالب وتوليد الخطة بالـ AI'
        );
      } finally {
        setIsAiLoading(false);
      }
    },
    [weekStartDate, selectedDays, startSurahNumber, startAyahNumber]
  );

  // Trigger AI generation automatically upon opening or changing selected student
  useEffect(() => {
    if (isOpen && selectedStudentId) {
      const student =
        studentsList.find((s) => s.id === selectedStudentId) || preselectedStudent;
      const sNum = student?.currentProgress?.surah
        ? resolveSurahNumber(student.currentProgress.surah)
        : (student?.currentLevel === 'TALQEEN_BEGINNER' || student?.currentLevel === 'JUZ_AMMA_TABARAK' ? 78 : 1);
      const aNum = Number(student?.currentProgress?.ayah) || 1;
      generatePlanWithAI(selectedStudentId, undefined, sNum, aNum);
    }
  }, [isOpen, selectedStudentId]);

  if (!isOpen) return null;

  const currentStudent =
    studentsList.find((s) => s.id === selectedStudentId) || preselectedStudent;

  const toggleDay = (day: DayOfWeek) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  // Re-run AI generation on demand
  const handleRegenerateAI = () => {
    if (selectedStudentId) {
      generatePlanWithAI(selectedStudentId, targetPace);
    }
  };

  // Official Approval & Activation
  const handleSaveAndApprove = async () => {
    if (!selectedStudentId) {
      setError('يرجى تحديد الطالب أولاً');
      return;
    }
    setError(null);
    setIsSubmitting(true);

    try {
      const res: any = await planService.generateAdaptivePlan({
        studentId: selectedStudentId,
        weekStartDate,
        targetPace,
        daysToInclude: selectedDays,
        startSurahNumber,
        startAyahNumber,
        notes,
        aiRecommendation: aiAdvice || undefined,
        saveImmediately: true,
      });

      const savedPlan = res?.dailyTargets ? res : (res?.data || res);
      onSuccess(savedPlan);
      onClose();
    } catch (err: any) {
      console.error('Failed to save adaptive plan:', err);
      setError(err.response?.data?.message || err.message || 'فشل في اعتماد وحفظ الخطة الأسبوعية');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Ensure preselectedStudent is present in student options list
  const combinedStudents = React.useMemo(() => {
    if (preselectedStudent && !studentsList.some((s) => s.id === preselectedStudent.id)) {
      return [preselectedStudent, ...studentsList];
    }
    return studentsList;
  }, [studentsList, preselectedStudent]);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white rounded-3xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#1C4B33] text-white flex items-center justify-center shadow-sm">
              <Brain className="w-5 h-5 text-[#C28E5C]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-slate-900">
                  توليد خطة الحفظ الذكية بالـ AI
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <Sparkles className="w-3 h-3 text-emerald-600" />
                  <span>توليد تلقائي ذكي</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                تحليل تلقائي لمستوى الطالب وسجل التسميع والحضور لاقتراح الخطة المثلى دون تدخل يدوي
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-200/70 hover:bg-slate-300 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-7 space-y-6 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Student Selector */}
          <div>
            <label className="block text-xs font-black text-slate-800 mb-1.5">
              الطالب المستهدف
            </label>
            <div className="relative">
              <select
                value={selectedStudentId}
                disabled={Boolean(preselectedStudent)}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full h-11 px-4 pr-10 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33] transition-all disabled:bg-slate-100 disabled:cursor-not-allowed cursor-pointer"
              >
                {combinedStudents.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} {st.halaqahName ? `(${st.halaqahName})` : ''}
                  </option>
                ))}
              </select>
              <BookOpen className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {studentMeta && (
              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-600 font-medium">
                <span className="font-bold text-slate-800">
                  المستوى: {formatStudentQuranLevel(studentMeta.currentLevel || currentStudent?.currentLevel)}
                </span>
                <span className="text-slate-300">•</span>
                <span>المحفوظ: {formatMemorizedCount(studentMeta.memorizedJuzCount ?? 0, studentMeta.currentLevel || currentStudent?.currentLevel)}</span>
                <span className="text-slate-300">•</span>
                <span className="text-emerald-700 font-bold">
                  نسبة الحضور: {studentMeta.attendanceRate ?? 100}%
                </span>
                <span className="text-slate-300">•</span>
                <span>جلسات التسميع المحللة: {studentMeta.recentSessionsCount ?? 0}</span>
              </div>
            )}
          </div>

          {/* Starting Quranic Position Selector */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50/80 via-slate-50 to-emerald-50/80 border border-emerald-200/90 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <span className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#1C4B33]" />
                <span>نقطة انطلاق الخطة القرآنية (مأخوذة من مسار الطالب الفعلي)</span>
              </span>
              {currentStudent?.currentProgress?.surah && (
                <span className="text-[11px] font-bold text-emerald-800 bg-white px-2.5 py-0.5 rounded-lg border border-emerald-300 shadow-3xs self-start sm:self-auto">
                  المقرر الحالي المسجل: {currentStudent.currentProgress.surah} (آية {currentStudent.currentProgress.ayah || 1})
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  سورة البداية المستهدفة
                </label>
                <select
                  value={startSurahNumber}
                  onChange={(e) => {
                    const sNum = Number(e.target.value);
                    setStartSurahNumber(sNum);
                    generatePlanWithAI(selectedStudentId, targetPace, sNum, startAyahNumber);
                  }}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-emerald-300 text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33] cursor-pointer"
                >
                  {QURAN_SURAHS.map((s) => (
                    <option key={s.number} value={s.number}>
                      {s.number}. سورة {s.name} ({s.totalAyahs} آية)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  آية البداية
                </label>
                <input
                  type="number"
                  min={1}
                  value={startAyahNumber}
                  onChange={(e) => {
                    const aNum = Math.max(1, Number(e.target.value) || 1);
                    setStartAyahNumber(aNum);
                  }}
                  onBlur={() => {
                    generatePlanWithAI(selectedStudentId, targetPace, startSurahNumber, startAyahNumber);
                  }}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-emerald-300 text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33]"
                />
              </div>
            </div>
          </div>

          {/* 2. AI Loading State or AI Diagnosis Result */}
          {isAiLoading ? (
            <div className="p-8 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-[#C28E5C] mx-auto" />
              <div className="space-y-1">
                <h4 className="text-sm font-black text-amber-950">
                  جاري تشخيص السجل الأكاديمي للطالب عبر الذكاء الاصطناعي...
                </h4>
                <p className="text-xs text-amber-800 max-w-md mx-auto">
                  يقوم مستشار بَيَان الذكي (Google Gemini) بتحليل درجات التسميع السابقة، أخطاء الحفظ والتجويد، ونسبة الالتزام لاقتراح الوتيرة والأوراد تلقائياً.
                </p>
              </div>
            </div>
          ) : (
            aiAdvice && (
              <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50/60 to-amber-50 border border-amber-200/90 shadow-2xs space-y-3 animate-in fade-in duration-300">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/80 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-[#1C4B33] text-[#C28E5C] flex items-center justify-center shadow-xs">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900">
                        تشخيص المستشار التربوي الذكي بالذكاء الاصطناعي
                      </h4>
                      <span className="text-[10px] font-bold text-amber-800">
                        {aiAdvice.generatedByAI ? 'Google Gemini 1.5 Live' : 'محرك بَيَان الذكي'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-white text-emerald-900 border border-emerald-200 shadow-2xs">
                      الوتيرة: {TARGET_PACE_LABELS[aiAdvice.recommendedPace] || targetPace}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-white text-slate-800 border border-slate-200 shadow-2xs">
                      السرعة:{' '}
                      {aiAdvice.learningVelocity === 'HIGH'
                        ? 'سريعة ومتقدمة'
                        : aiAdvice.learningVelocity === 'STRUGGLING'
                        ? 'تحتاج تثبيتاً ودعماً'
                        : 'منتظمة ومستقرة'}
                    </span>
                  </div>
                </div>

                <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>مجال التركيز الأساسي: {aiAdvice.primaryFocus}</span>
                </div>

                {/* Pedagogical Advice for Teacher */}
                {aiAdvice.pedagogicalAdvice && (
                  <div className="text-xs space-y-1 bg-white/90 p-3.5 rounded-xl border border-amber-200/80">
                    <span className="font-black text-[#1C4B33] flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5 text-[#1C4B33]" />
                      توجيه المستشار الذكي للشيخ المحفّظ داخل الحلقة:
                    </span>
                    <p className="leading-relaxed font-medium text-slate-700">
                      {aiAdvice.pedagogicalAdvice}
                    </p>
                  </div>
                )}

                {/* Parent Message */}
                {aiAdvice.parentAdvice && (
                  <div className="text-xs space-y-1 bg-white/90 p-3.5 rounded-xl border border-amber-200/80">
                    <span className="font-black text-amber-900 flex items-center gap-1">
                      <MessageSquareQuote className="w-3.5 h-3.5 text-[#C28E5C]" />
                      رسالة المتابعة والتشجيع الموجهة لولي الأمر:
                    </span>
                    <p className="leading-relaxed font-medium text-slate-700">
                      {aiAdvice.parentAdvice}
                    </p>
                  </div>
                )}
              </div>
            )
          )}

          {/* 3. Generated Daily Targets (5 Days) */}
          {previewTargets && previewTargets.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-slate-900">
                    جدول الأوراد الأسبوعية المقترحة ({previewTargets.length} أيام دراسية)
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    تم الحساب القرآني الدقيق
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsFineTuningOpen((prev) => !prev)}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1 underline underline-offset-4 cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 text-slate-500" />
                  <span>{isFineTuningOpen ? 'إخفاء خيارات الضبط' : 'تعديلات طفيفة قبل الاعتماد (اختياري)'}</span>
                  {isFineTuningOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
              </div>

              {/* Fine-Tuning Collapsible Controls for Teacher */}
              {isFineTuningOpen && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 animate-in fade-in duration-200 text-xs">
                  <span className="font-black text-slate-800 block">
                    خيارات تعديل المحفّظ الطفيفة (اختياري قبل الاعتماد الرسمي):
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        تعديل وتيرة الحفظ
                      </label>
                      <select
                        value={targetPace}
                        onChange={(e) => {
                          const p = e.target.value as TargetPace;
                          setTargetPace(p);
                        }}
                        className="w-full h-9 px-3 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33]"
                      >
                        {Object.values(TargetPace).map((pace) => (
                          <option key={pace} value={pace}>
                            {TARGET_PACE_LABELS[pace]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        تاريخ بداية الأسبوع
                      </label>
                      <input
                        type="date"
                        value={weekStartDate}
                        onChange={(e) => setWeekStartDate(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={handleRegenerateAI}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-3xs"
                    >
                      <RotateCcw className="w-3 h-3 text-[#C28E5C]" />
                      <span>إعادة الحساب وفق التعديل</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Targets Cards */}
              <div className="space-y-2">
                {previewTargets.map((target, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-slate-50/90 border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-white transition-all shadow-3xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-[#1C4B33] text-white text-[11px] font-black">
                        {DAY_OF_WEEK_LABELS[target.dayOfWeek]}
                      </span>
                      <span className="text-xs font-bold text-slate-500">
                        {new Date(target.date).toLocaleDateString('ar-EG', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {target.newMemorization && (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 font-bold">
                          🟢 حفظ: {target.newMemorization.description}
                        </span>
                      )}
                      {target.minorReview && (
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-900 border border-blue-200 font-bold">
                          🔵 مراجعة: {target.minorReview.description}
                        </span>
                      )}
                      {target.majorReview && (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 font-bold">
                          🟡 تثبيت: {target.majorReview.description}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Notes & Teacher Remarks */}
          <div>
            <label className="block text-xs font-black text-slate-800 mb-1.5">
              ملاحظات وتوجيهات الخطة الأسبوعية
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="توجيهات المحفّظ أو نصيحة الذكاء الاصطناعي المعتمدة..."
              className="w-full p-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4B33] transition-all"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-5 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-500 font-medium">
            بمجرد الاعتماد، ستُفعّل الخطة فوراً في ملف الطالب وتُسجّل في أرشيفه الأسبوعي الدائم.
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs sm:text-sm font-bold hover:bg-slate-100 transition-all cursor-pointer"
            >
              إلغاء
            </button>

            <button
              type="button"
              onClick={handleSaveAndApprove}
              disabled={isSubmitting || isAiLoading || !previewTargets}
              className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white text-xs sm:text-sm font-black transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>جاري الاعتماد والتفعيل...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>اعتماد وتفعيل الخطة الأسبوعية رسمياً</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
