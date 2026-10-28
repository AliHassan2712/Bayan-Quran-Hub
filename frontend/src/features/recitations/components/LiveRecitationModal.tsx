'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  RecitationType,
  RecitationRating,
  CreateRecitationPayload,
  RECITATION_TYPE_LABELS,
  RECITATION_RATING_LABELS,
  RECITATION_RATING_BADGES,
} from '../types/recitation.types';
import {
  Modal,
  Button,
  QURAN_SURAHS,
  formatStudentQuranLevel,
  formatHalaqahLevel,
  getJuzDisplayName,
} from '@/shared';
import { planService } from '@/features/plans/services/plan.service';
import {
  WeeklyPlanItem,
  DailyTargetStatus,
  DayOfWeek,
  DAY_OF_WEEK_LABELS,
  IDailyPlanTarget,
} from '@/features/plans/types/plan.types';
import {
  BookOpen,
  Plus,
  Minus,
  Sparkles,
  AlertTriangle,
  Award,
  CheckCircle2,
  XCircle,
  User,
  GraduationCap,
  FileText,
  Flame,
  RotateCcw,
  Layers,
  ArrowRight,
  Info,
  Calendar,
  Target,
  Loader2,
} from 'lucide-react';

export interface StudentOption {
  id: string;
  name: string;
  halaqahId?: string;
  halaqahName?: string;
  currentLevel?: string;
  currentProgress?: {
    surah?: string;
    ayah?: number;
    juz?: number;
  };
}

export interface HalaqahOption {
  id: string;
  name: string;
  level?: string;
}

interface LiveRecitationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (payload: CreateRecitationPayload) => Promise<void>;
  preselectedStudent?: StudentOption | null;
  preselectedHalaqahId?: string;
  studentsList?: StudentOption[];
  halaqatList?: HalaqahOption[];
}

export const LiveRecitationModal: React.FC<LiveRecitationModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  preselectedStudent,
  preselectedHalaqahId,
  studentsList = [],
  halaqatList = [],
}) => {
  // 1. Selection State
  const [selectedHalaqahId, setSelectedHalaqahId] = useState<string>('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [sessionType, setSessionType] = useState<RecitationType>(
    RecitationType.NEW_MEMORIZATION
  );

  // 2. Quran Range State
  const [fromSurah, setFromSurah] = useState<string>('الفاتحة');
  const [fromAyah, setFromAyah] = useState<number>(1);
  const [toSurah, setToSurah] = useState<string>('الفاتحة');
  const [toAyah, setToAyah] = useState<number>(7);

  // 3. Mistakes Counters
  const [memorizationMistakes, setMemorizationMistakes] = useState<number>(0);
  const [tajweedMistakes, setTajweedMistakes] = useState<number>(0);
  const [alertMistakes, setAlertMistakes] = useState<number>(0);

  // 4. Notes & UX state
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // 5. Active Weekly Plan Integration State
  const [activePlan, setActivePlan] = useState<WeeklyPlanItem | null>(null);
  const [isLoadingPlan, setIsLoadingPlan] = useState<boolean>(false);
  const [selectedPlanTargetDay, setSelectedPlanTargetDay] = useState<string | null>(null);
  const [planPrefilledNotice, setPlanPrefilledNotice] = useState<string | null>(null);

  // Fetch active plan whenever selected student changes
  useEffect(() => {
    if (!selectedStudentId) {
      setActivePlan(null);
      setSelectedPlanTargetDay(null);
      return;
    }

    let isMounted = true;
    setIsLoadingPlan(true);

    planService
      .getStudentActivePlan(selectedStudentId)
      .then((plan) => {
        if (!isMounted) return;
        setActivePlan(plan);
        if (plan && plan.dailyTargets && plan.dailyTargets.length > 0) {
          const daysOrder = [
            DayOfWeek.SUNDAY,
            DayOfWeek.MONDAY,
            DayOfWeek.TUESDAY,
            DayOfWeek.WEDNESDAY,
            DayOfWeek.THURSDAY,
            DayOfWeek.FRIDAY,
            DayOfWeek.SATURDAY,
          ];
          const todayEnum = daysOrder[new Date().getDay()];
          const matched =
            plan.dailyTargets.find((t) => t.dayOfWeek === todayEnum) ||
            plan.dailyTargets.find((t) => t.status === DailyTargetStatus.PENDING) ||
            plan.dailyTargets[0];

          if (matched) {
            setSelectedPlanTargetDay(matched.dayOfWeek);
            applyPlanTarget(matched, RecitationType.NEW_MEMORIZATION);
            setPlanPrefilledNotice(
              `✨ تم تعيين مقرر التسميع تلقائياً وفق خطة الذكاء الاصطناعي ليوم (${DAY_OF_WEEK_LABELS[matched.dayOfWeek] || matched.dayOfWeek})`
            );
          }
        }
      })
      .catch((err) => {
        console.warn('Failed to load active plan for recitation:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingPlan(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedStudentId]);

  // Helper to prefill Quran range directly from a weekly plan target
  const applyPlanTarget = (
    target: IDailyPlanTarget,
    type: RecitationType = RecitationType.NEW_MEMORIZATION
  ) => {
    setSelectedPlanTargetDay(target.dayOfWeek);
    setSessionType(type);

    let range = target.newMemorization;
    if (type === RecitationType.MINOR_REVIEW && target.minorReview) {
      range = target.minorReview;
    } else if (type === RecitationType.MAJOR_REVIEW && target.majorReview) {
      range = target.majorReview;
    }

    if (range) {
      const cleanSurah = range.surahName.replace(/^سورة\s+/, '').trim();
      setFromSurah(cleanSurah);
      setToSurah(cleanSurah);
      setFromAyah(range.fromAyah || 1);
      setToAyah(range.toAyah || 1);
      setNotes((prev) => {
        const planNote = `تسميع مقرر الخطة الأسبوعية (${DAY_OF_WEEK_LABELS[target.dayOfWeek] || target.dayOfWeek}): ${range?.description || range?.surahName}`;
        if (prev.includes('تسميع مقرر الخطة')) return prev;
        return prev ? `${prev} • ${planNote}` : planNote;
      });
      setPlanPrefilledNotice(
        `✨ تم ضبط المقرر تلقائياً: ${range.surahName} (الآيات ${range.fromAyah || 1} - ${range.toAyah || 1})`
      );
    }
  };

  // Initialize or synchronize selections when modal opens or props change
  useEffect(() => {
    if (!isOpen) return;

    const initialHalaqah =
      preselectedHalaqahId ||
      preselectedStudent?.halaqahId ||
      (halaqatList.length === 1 ? halaqatList[0].id : '');

    if (initialHalaqah) {
      setSelectedHalaqahId(initialHalaqah);
    }

    if (preselectedStudent) {
      setSelectedStudentId(preselectedStudent.id);
      applyStudentProgress(preselectedStudent);
    }
  }, [isOpen, preselectedHalaqahId, preselectedStudent, halaqatList]);

  // Compute filtered students list based on selected halaqah
  const availableStudents = useMemo(() => {
    let list = [...studentsList];
    if (preselectedStudent && !list.some((s) => s.id === preselectedStudent.id)) {
      list = [preselectedStudent, ...list];
    }
    if (!selectedHalaqahId) return list;
    return list.filter((s) => {
      if (!s.halaqahId) return true;
      return (
        s.halaqahId.toString() === selectedHalaqahId.toString() ||
        (preselectedStudent && s.id === preselectedStudent.id)
      );
    });
  }, [studentsList, selectedHalaqahId, preselectedStudent]);

  // Find currently selected student object
  const currentStudent = useMemo(() => {
    if (!selectedStudentId) return null;
    if (preselectedStudent && preselectedStudent.id === selectedStudentId) {
      return preselectedStudent;
    }
    return availableStudents.find((s) => s.id === selectedStudentId) || studentsList.find((s) => s.id === selectedStudentId) || null;
  }, [selectedStudentId, preselectedStudent, availableStudents, studentsList]);

  // Auto-select when only one student is available and no student is selected yet
  useEffect(() => {
    if (!selectedStudentId && availableStudents.length === 1) {
      setSelectedStudentId(availableStudents[0].id);
      applyStudentProgress(availableStudents[0]);
    }
  }, [availableStudents, selectedStudentId]);

  // Helper to prefill Quran range from a student's currentProgress
  const applyStudentProgress = (student: StudentOption) => {
    if (student.currentProgress?.surah) {
      const cleanSurah = student.currentProgress.surah.replace(/^سورة\s+/, '').trim();
      setFromSurah(cleanSurah);
      setToSurah(cleanSurah);
      const startAyah = student.currentProgress.ayah || 1;
      setFromAyah(startAyah);
      setToAyah(startAyah + 10);
    } else {
      setFromSurah('الفاتحة');
      setToSurah('الفاتحة');
      setFromAyah(1);
      setToAyah(7);
    }
  };

  // Handle halaqah change
  const handleHalaqahChange = (hId: string) => {
    setSelectedHalaqahId(hId);
    setError(null);

    // Keep preselected student if applicable
    if (preselectedStudent && preselectedStudent.id === selectedStudentId) {
      return;
    }

    // If current selected student is not in this new halaqah, reset student selection
    const studentInHalaqah = availableStudents.find(
      (s) => s.id === selectedStudentId && (!s.halaqahId || s.halaqahId.toString() === hId.toString())
    );
    if (!studentInHalaqah) {
      setSelectedStudentId('');
    }
  };

  // Handle student change
  const handleStudentChange = (sId: string) => {
    setSelectedStudentId(sId);
    setError(null);

    const found = studentsList.find((s) => s.id === sId);
    if (found) {
      applyStudentProgress(found);
    }
  };

  // Surah change handlers
  const handleFromSurahChange = (surahName: string) => {
    setFromSurah(surahName);
    // If toSurah was empty or matching old fromSurah, keep them in sync
    if (!toSurah || toSurah === fromSurah) {
      setToSurah(surahName);
    }
  };

  // Quick ayah additions
  const handleAddAyahs = (count: number) => {
    setToAyah(Math.max(1, fromAyah + count));
  };

  // Real-time Score and Rating Calculation
  const deductions =
    memorizationMistakes * 3 + tajweedMistakes * 1.5 + alertMistakes * 0.5;
  const calculatedScore = Math.max(0, Math.min(100, Math.round(100 - deductions)));

  let calculatedRating = RecitationRating.EXCELLENT;
  if (calculatedScore >= 95) calculatedRating = RecitationRating.EXCELLENT;
  else if (calculatedScore >= 85) calculatedRating = RecitationRating.VERY_GOOD;
  else if (calculatedScore >= 75) calculatedRating = RecitationRating.GOOD;
  else if (calculatedScore >= 65) calculatedRating = RecitationRating.ACCEPTABLE;
  else calculatedRating = RecitationRating.NEEDS_REPETITION;

  const isPassed =
    calculatedRating !== RecitationRating.NEEDS_REPETITION && calculatedScore >= 65;
  const ratingBadge = RECITATION_RATING_BADGES[calculatedRating];

  // Quick note tag helper
  const addQuickNote = (tag: string) => {
    setNotes((prev) => (prev ? `${prev} • ${tag}` : tag));
  };

  // Reset counters
  const handleResetCounters = () => {
    setMemorizationMistakes(0);
    setTajweedMistakes(0);
    setAlertMistakes(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedHalaqahId) {
      setError('يرجى اختيار الحلقة القرآنية أولاً');
      return;
    }
    if (!selectedStudentId) {
      setError('يرجى اختيار الطالب المراد تسميعه');
      return;
    }
    if (!fromSurah.trim() || !toSurah.trim()) {
      setError('يرجى تحديد سور البداية والنهاية');
      return;
    }
    if (fromAyah < 1 || toAyah < 1) {
      setError('رقم الآية يجب أن يكون 1 على الأقل');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSuccess({
        studentId: selectedStudentId,
        halaqahId: selectedHalaqahId,
        weeklyPlanId: activePlan?._id || (activePlan as any)?.id,
        planTargetDay: selectedPlanTargetDay || undefined,
        planTargetType: sessionType,
        sessionType,
        fromSurah: fromSurah.trim(),
        fromAyah: Number(fromAyah),
        toSurah: toSurah.trim(),
        toAyah: Number(toAyah),
        memorizationMistakes,
        tajweedMistakes,
        alertMistakes,
        score: calculatedScore,
        rating: calculatedRating,
        passed: isPassed,
        notes: notes.trim(),
      });
      handleResetCounters();
      setNotes('');
      onClose();
    } catch (err: any) {
      setError(err.message || 'فشل في توثيق جلسة التسميع');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="منصة التسميع والتقييم المباشر"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Error Notification */}
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. DEPENDENT SELECTION: Step 1 Halaqah -> Step 2 Student */}
        <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Step 1: Halaqah */}
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-bayan-olive" />
                <span>1. الحلقة القرآنية</span>
                <span className="text-rose-500">*</span>
              </label>
              <select
                value={selectedHalaqahId}
                onChange={(e) => handleHalaqahChange(e.target.value)}
                disabled={Boolean(preselectedHalaqahId && halaqatList.length <= 1)}
                className="w-full text-xs font-bold bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-bayan-olive disabled:bg-slate-100 disabled:text-slate-500 cursor-pointer"
                required
              >
                <option value="">-- اختر الحلقة القرآنية --</option>
                {halaqatList.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} {h.level ? `(${formatHalaqahLevel(h.level)})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Step 2: Student (Locked until halaqah is selected) */}
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-bayan-gold" />
                <span>2. الطالب المراد تسميعه</span>
                <span className="text-rose-500">*</span>
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => handleStudentChange(e.target.value)}
                disabled={Boolean(preselectedStudent) || (!selectedHalaqahId && availableStudents.length === 0)}
                className={`w-full text-xs font-bold border rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-bayan-olive transition-colors ${
                  !selectedStudentId && !selectedHalaqahId
                    ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-white border-slate-200 text-slate-800 cursor-pointer'
                }`}
                required
              >
                {!selectedStudentId && !selectedHalaqahId ? (
                  <option value="">← اختر الحلقة أولاً لعرض طلابها</option>
                ) : availableStudents.length === 0 ? (
                  <option value="">⚠️ لا يوجد طلاب مسجلون في هذه الحلقة</option>
                ) : (
                  <>
                    <option value="">-- اختر الطالب ({availableStudents.length} طلاب) --</option>
                    {availableStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.currentLevel ? `[${formatStudentQuranLevel(s.currentLevel)}]` : ''}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Student Milestone Chip (Appears once a student is chosen) */}
          {currentStudent && (
            <div className="pt-2 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-[11px]">
                  ✓
                </div>
                <div>
                  <span className="font-extrabold text-slate-800">{currentStudent.name}</span>
                  {currentStudent.currentLevel && (
                    <span className="mr-2 text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {formatStudentQuranLevel(currentStudent.currentLevel)}
                    </span>
                  )}
                  {currentStudent.currentProgress?.surah && (
                    <span className="text-[11px] text-slate-500 mr-2">
                      (آخر إنجاز: {currentStudent.currentProgress.surah} - آية {currentStudent.currentProgress.ayah || 1})
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => applyStudentProgress(currentStudent)}
                className="text-[11px] font-bold text-bayan-olive hover:underline cursor-pointer"
              >
                إعادة ضبط المقطع من تقدم الطالب
              </button>
            </div>
          )}

          {/* Weekly Plan Integration Banner */}
          {currentStudent && (
            <div className="pt-3 border-t border-slate-200/60">
              {isLoadingPlan ? (
                <div className="p-3 rounded-xl bg-slate-50 text-slate-500 text-xs flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
                  <span>جاري استدعاء خطة الحفظ الأسبوعية للطالب...</span>
                </div>
              ) : activePlan && activePlan.dailyTargets && activePlan.dailyTargets.length > 0 ? (
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50/40 to-emerald-50 border border-emerald-200/90 space-y-2.5">
                  {/* Home Preparation Notice Banner if student marked readiness */}
                  {activePlan.dailyTargets.some(
                    (t) =>
                      t.notes &&
                      t.notes.includes('[تم التحضير المنزلي من الطالب بنجاح]') &&
                      t.status !== DailyTargetStatus.COMPLETED
                  ) && (
                    <div className="p-2.5 rounded-xl bg-emerald-600 text-white flex items-center justify-between text-xs font-black shadow-xs animate-pulse">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                        <span>الطالب أتم التحضير المنزلي لورده ومستعد للتسميع في الحلقة بحمد الله</span>
                      </div>
                      <span className="bg-white/20 text-white px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0">
                        جاهز للتسميع ⚡
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-black text-emerald-950">
                      <Sparkles className="w-4 h-4 text-emerald-700" />
                      <span>خطة الحفظ المعتمدة للأسبوع ({activePlan.title})</span>
                    </div>
                    <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-white border border-emerald-300 text-emerald-800 shadow-3xs">
                      إنجاز الخطة: {activePlan.overallCompletionRate ?? 0}%
                    </span>
                  </div>

                  <p className="text-[11px] text-emerald-900/80 font-medium">
                    اختر المقرّر المراد تسميعه لتطبيقه بنقرة واحدة وربط الجلسة بالخطة 100%:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {activePlan.dailyTargets.map((target) => {
                      const isTargetSelected = selectedPlanTargetDay === target.dayOfWeek;
                      const isCompleted = target.status === DailyTargetStatus.COMPLETED;
                      const isHomePrepared =
                        target.notes &&
                        target.notes.includes('[تم التحضير المنزلي من الطالب بنجاح]');

                      return (
                        <div
                          key={target.dayOfWeek}
                          className={`p-2 rounded-xl border text-xs transition-all flex flex-col justify-between space-y-1.5 ${
                            isTargetSelected
                              ? 'bg-white border-emerald-500 ring-2 ring-emerald-300 shadow-xs'
                              : isCompleted
                              ? 'bg-emerald-50/60 border-emerald-200 text-slate-600'
                              : 'bg-white/90 border-slate-200/90 text-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between flex-wrap gap-1">
                            <span className="font-extrabold text-[11px] text-emerald-950">
                              {DAY_OF_WEEK_LABELS[target.dayOfWeek] || target.dayOfWeek}
                            </span>
                            <div className="flex items-center gap-1">
                              {isHomePrepared && !isCompleted && (
                                <span className="text-[10px] font-black text-emerald-800 bg-emerald-100 px-1 py-0.2 rounded border border-emerald-300">
                                  ⚡ جاهز
                                </span>
                              )}
                              {isCompleted ? (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded">
                                  مُنجز ✓
                                </span>
                              ) : (
                                <span className="text-[10px] font-medium text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                                  قيد التسميع
                                </span>
                              )}
                            </div>
                          </div>

                          {target.newMemorization && (
                            <button
                              type="button"
                              onClick={() => applyPlanTarget(target, RecitationType.NEW_MEMORIZATION)}
                              className="text-right text-[11px] font-black text-emerald-800 hover:text-emerald-950 hover:underline cursor-pointer truncate"
                              title={target.newMemorization.description}
                            >
                              🎯 حفظ: {target.newMemorization.surahName} ({target.newMemorization.fromAyah} - {target.newMemorization.toAyah})
                            </button>
                          )}

                          {target.minorReview && (
                            <button
                              type="button"
                              onClick={() => applyPlanTarget(target, RecitationType.MINOR_REVIEW)}
                              className="text-right text-[10px] font-bold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer truncate"
                              title={target.minorReview.description}
                            >
                              📖 مراجعة: {target.minorReview.surahName}
                            </button>
                          )}

                          {target.majorReview && (
                            <button
                              type="button"
                              onClick={() => applyPlanTarget(target, RecitationType.MAJOR_REVIEW)}
                              className="text-right text-[10px] font-bold text-amber-800 hover:text-amber-950 hover:underline cursor-pointer truncate"
                              title={target.majorReview.description}
                            >
                              🔄 تثبيت: {target.majorReview.description || target.majorReview.surahName}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {selectedPlanTargetDay && (
                    <div className="text-[11px] font-bold text-emerald-800 bg-white/90 p-2 rounded-xl border border-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>
                        جلسة التسميع مربوطة بمقرر يوم ({DAY_OF_WEEK_LABELS[selectedPlanTargetDay as DayOfWeek] || selectedPlanTargetDay}) — سيتم تحديث الخطة بنجاح وتوثيق تقدمها 100%!
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 flex items-center justify-between">
                  <span>لا توجد خطة أسبوعية معتمدة لهذا الطالب حالياً. يمكنك إجراء تسميع حر وسيتم توثيق تقدم الطالب.</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* AI Plan Auto-fill Notice Banner */}
        {planPrefilledNotice && (
          <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-amber-500/15 border border-emerald-500/30 text-emerald-950 text-xs font-black flex items-center justify-between shadow-2xs animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-700 shrink-0 animate-pulse" />
              <span>{planPrefilledNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setPlanPrefilledNotice(null)}
              className="text-emerald-800 hover:text-emerald-950 font-bold p-1 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* 2. Session Type Segmentation */}
        <div className="space-y-1.5">
          <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-[#1C4B33]" />
            <span>نوع جلسة التسميع</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {Object.values(RecitationType).map((type) => {
              const isActive = sessionType === type;
              return (
                <button
                  type="button"
                  key={type}
                  onClick={() => setSessionType(type)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-black border transition-all text-center cursor-pointer ${
                    isActive
                      ? 'bg-[#1C4B33] text-white border-[#143725] shadow-md ring-2 ring-[#1C4B33]/30'
                      : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {RECITATION_TYPE_LABELS[type]}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Quran Range Selector */}
        <div className="p-4 rounded-2xl bg-white border border-slate-300 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#1C4B33]" />
              <span>نطاق المقطع المتلو</span>
            </h4>
            {/* Quick preset buttons */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-600 font-extrabold ml-1">زيادة سريعة:</span>
              <button
                type="button"
                onClick={() => handleAddAyahs(5)}
                className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 cursor-pointer border border-slate-300 transition-colors"
              >
                +5 آيات
              </button>
              <button
                type="button"
                onClick={() => handleAddAyahs(10)}
                className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 cursor-pointer border border-slate-300 transition-colors"
              >
                +10 آيات
              </button>
              <button
                type="button"
                onClick={() => handleAddAyahs(15)}
                className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 cursor-pointer border border-slate-300 transition-colors"
              >
                وجه (+15)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* From */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-300 space-y-1.5">
              <span className="text-[11px] font-black text-[#1C4B33] block">
                موضع البداية
              </span>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <select
                    value={fromSurah}
                    onChange={(e) => handleFromSurahChange(e.target.value)}
                    className="w-full text-xs font-bold bg-white border border-slate-300 rounded-lg px-2.5 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1C4B33]"
                    required
                  >
                    {QURAN_SURAHS.map((s) => (
                      <option key={s.number} value={s.name}>
                        {s.number}. سورة {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <input
                    type="number"
                    min="1"
                    value={fromAyah}
                    onChange={(e) => setFromAyah(Math.max(1, Number(e.target.value)))}
                    placeholder="الآية"
                    className="w-full text-xs font-bold bg-white border border-slate-300 rounded-lg px-2 py-2 text-center text-slate-800"
                    required
                  />
                </div>
              </div>
            </div>

            {/* To */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-300 space-y-1.5">
              <span className="text-[11px] font-black text-[#C28E5C] block">
                موضع النهاية
              </span>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <select
                    value={toSurah}
                    onChange={(e) => setToSurah(e.target.value)}
                    className="w-full text-xs font-bold bg-white border border-slate-300 rounded-lg px-2.5 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1C4B33]"
                    required
                  >
                    {QURAN_SURAHS.map((s) => (
                      <option key={s.number} value={s.name}>
                        {s.number}. سورة {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <input
                    type="number"
                    min="1"
                    value={toAyah}
                    onChange={(e) => setToAyah(Math.max(1, Number(e.target.value)))}
                    placeholder="الآية"
                    className="w-full text-xs font-bold bg-white border border-slate-300 rounded-lg px-2 py-2 text-center text-slate-800"
                    required
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Interactive Mistakes Counters */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-500" />
              <span>لوحة رصد الأخطاء الفورية أثناء التسميع</span>
            </h4>
            <button
              type="button"
              onClick={handleResetCounters}
              className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 flex items-center gap-1 border border-slate-300 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
              <span>تصفير العدادات</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Memorization Mistakes */}
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col justify-between space-y-2.5 shadow-2xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-rose-950">أخطاء الحفظ</span>
                  <span className="text-[11px] font-black text-rose-800 bg-rose-100 px-2 py-0.5 rounded-md border border-rose-200">
                    -3 درجات
                  </span>
                </div>
                <p className="text-[10px] text-rose-900 font-bold mt-0.5">نسيان وتوقف يحتاج فتح</p>
              </div>

              <div className="flex items-center justify-between bg-white rounded-xl p-1.5 border border-rose-300">
                <button
                  type="button"
                  onClick={() => setMemorizationMistakes((prev) => Math.max(0, prev - 1))}
                  className="w-9 h-9 rounded-lg bg-rose-100 text-rose-900 hover:bg-rose-200 flex items-center justify-center font-black transition-colors cursor-pointer border border-rose-200"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-2xl font-black text-rose-950 font-mono">
                  {memorizationMistakes}
                </span>
                <button
                  type="button"
                  onClick={() => setMemorizationMistakes((prev) => prev + 1)}
                  className="w-9 h-9 rounded-lg bg-rose-700 text-white hover:bg-rose-800 flex items-center justify-center font-black transition-colors shadow-sm cursor-pointer border border-rose-800"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Tajweed Mistakes */}
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col justify-between space-y-2.5 shadow-2xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-amber-950">أخطاء التجويد</span>
                  <span className="text-[11px] font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-200">
                    -1.5 درجة
                  </span>
                </div>
                <p className="text-[10px] text-amber-900 font-bold mt-0.5">مخارج، غنن، مدود، قلقلة</p>
              </div>

              <div className="flex items-center justify-between bg-white rounded-xl p-1.5 border border-amber-300">
                <button
                  type="button"
                  onClick={() => setTajweedMistakes((prev) => Math.max(0, prev - 1))}
                  className="w-9 h-9 rounded-lg bg-amber-100 text-amber-950 hover:bg-amber-200 flex items-center justify-center font-black transition-colors cursor-pointer border border-amber-200"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-2xl font-black text-amber-950 font-mono">
                  {tajweedMistakes}
                </span>
                <button
                  type="button"
                  onClick={() => setTajweedMistakes((prev) => prev + 1)}
                  className="w-9 h-9 rounded-lg bg-amber-600 text-white hover:bg-amber-700 flex items-center justify-center font-black transition-colors shadow-sm cursor-pointer border border-amber-700"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Alerts */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between space-y-2.5 shadow-2xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800">تنبيهات خفيفة</span>
                  <span className="text-[11px] font-black text-slate-700 bg-slate-200 px-2 py-0.5 rounded-md border border-slate-300">
                    -0.5 درجة
                  </span>
                </div>
                <p className="text-[10px] text-slate-600 font-bold mt-0.5">حركات، سرعة، وقوف وابتداء</p>
              </div>

              <div className="flex items-center justify-between bg-white rounded-xl p-1.5 border border-slate-300">
                <button
                  type="button"
                  onClick={() => setAlertMistakes((prev) => Math.max(0, prev - 1))}
                  className="w-9 h-9 rounded-lg bg-slate-200 text-slate-900 hover:bg-slate-300 flex items-center justify-center font-black transition-colors cursor-pointer border border-slate-300"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-2xl font-black text-slate-900 font-mono">
                  {alertMistakes}
                </span>
                <button
                  type="button"
                  onClick={() => setAlertMistakes((prev) => prev + 1)}
                  className="w-9 h-9 rounded-lg bg-slate-800 text-white hover:bg-slate-900 flex items-center justify-center font-black transition-colors shadow-sm cursor-pointer border border-slate-900"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 5. Live Score & Performance Indicator */}
        <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3 shadow-lg border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#C28E5C]" />
              <span>النتيجة اللحظية للتسميع:</span>
            </span>
            <span
              className={`px-3 py-1 rounded-xl text-xs font-black border flex items-center gap-1.5 ${ratingBadge.bg} ${ratingBadge.text} ${ratingBadge.border}`}
            >
              <span className={`w-2 h-2 rounded-full ${ratingBadge.dot}`} />
              <span>{RECITATION_RATING_LABELS[calculatedRating]}</span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-3xl font-black font-mono tracking-tight text-white">
              {calculatedScore} / 100
            </div>
            <div className="flex-1">
              <div className="h-2.5 w-full bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                <div
                  className={`h-full transition-all duration-300 ${
                    calculatedScore >= 85
                      ? 'bg-emerald-500'
                      : calculatedScore >= 65
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${calculatedScore}%` }}
                />
              </div>
            </div>
            <div className="text-xs font-black">
              {isPassed ? (
                <span className="text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> مجاز للمقطع
                </span>
              ) : (
                <span className="text-rose-400 flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4" /> يحتاج إعادة
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 6. Teacher Notes & Quick Guidance Pills */}
        <div className="space-y-2">
          <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-[#1C4B33]" />
            <span>توجيهات الشيخ لولي الأمر والبيت</span>
          </label>

          {/* Quick Tags */}
          <div className="flex flex-wrap gap-1.5 pb-1">
            {[
              'تلاوة متقنة وممتازة',
              'انتبه لمخارج الحروف',
              'ضبط أزمنة المدود',
              'إظهار الغنة حركتين',
              'ترقيق الراء المكسورة',
              'مراجعة المتشابهات',
              'تمكين اللوح وتثبيته في البيت',
            ].map((tag) => (
              <button
                type="button"
                key={tag}
                onClick={() => addQuickNote(tag)}
                className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#1C4B33] hover:text-white text-slate-800 transition-colors border border-slate-300 cursor-pointer shadow-2xs"
              >
                + {tag}
              </button>
            ))}
          </div>

          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="اكتب ملاحظتك وتوجيهك للطالب وولي أمره..."
            className="w-full text-xs font-medium bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1C4B33]"
          />
        </div>

        {/* Action Buttons */}
        <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors cursor-pointer"
          >
            إلغاء
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white font-extrabold text-xs shadow-md border border-[#143725] inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4 ml-1" />
            )}
            <span>اعتماد وتوثيق جلسة التسميع</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
