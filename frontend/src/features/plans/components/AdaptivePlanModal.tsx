'use client';

import React, { useState } from 'react';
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
import { QURAN_SURAHS } from '@/shared';
import {
  Sparkles,
  Calendar,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Layers,
  Sliders,
  Save,
  Bot,
  Brain,
  MessageSquareQuote,
  ShieldCheck,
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

  const [targetPace, setTargetPace] = useState<TargetPace>(TargetPace.ONE_PAGE);
  const [startSurahNumber, setStartSurahNumber] = useState<number>(2); // Al-Baqarah
  const [startAyahNumber, setStartAyahNumber] = useState<number>(1);
  const [selectedDays, setSelectedDays] = useState<DayOfWeek[]>(DEFAULT_DAYS);
  const [notes, setNotes] = useState<string>('');

  // Preview State
  const [previewTargets, setPreviewTargets] = useState<IDailyPlanTarget[] | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [aiAdvice, setAiAdvice] = useState<AIPlanAdvice | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Sync selected student when preselectedStudent or studentsList changes
  React.useEffect(() => {
    if (preselectedStudent?.id) {
      setSelectedStudentId(preselectedStudent.id);
    } else if (studentsList.length > 0) {
      if (!studentsList.some((s) => s.id === selectedStudentId)) {
        setSelectedStudentId(studentsList[0].id);
      }
    } else {
      setSelectedStudentId('');
    }
    setPreviewTargets(null);
    setAiAdvice(null);
    setError(null);
  }, [preselectedStudent, studentsList]);

  if (!isOpen) return null;

  const currentStudent =
    studentsList.find((s) => s.id === selectedStudentId) || preselectedStudent;

  const toggleDay = (day: DayOfWeek) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  // AI Pedagogical Consultation & Plan Generation
  const handleAIConsultation = async () => {
    if (!selectedStudentId) {
      setError('يرجى تحديد الطالب أولاً');
      return;
    }
    setError(null);
    setIsAiLoading(true);

    try {
      const res: any = await planService.consultAIPlanRecommendation({
        studentId: selectedStudentId,
        weekStartDate,
        daysToInclude: selectedDays,
        startSurahNumber,
        startAyahNumber,
        saveImmediately: false,
      });

      const planData = res?.dailyTargets ? res : (res?.data || res);

      if (planData?.aiAdvice) {
        setAiAdvice(planData.aiAdvice);
        if (planData.aiAdvice.recommendedPace) {
          setTargetPace(planData.aiAdvice.recommendedPace);
        }
        if (planData.aiAdvice.pedagogicalAdvice) {
          setNotes(planData.aiAdvice.pedagogicalAdvice);
        }
      }
      if (Array.isArray(planData?.dailyTargets) && planData.dailyTargets.length > 0) {
        setPreviewTargets(planData.dailyTargets);
      }
    } catch (err: any) {
      console.error('Failed to consult AI for plan:', err);
      setError(
        err.response?.data?.message || err.message || 'فشل في استشارة الذكاء الاصطناعي للخطة'
      );
    } finally {
      setIsAiLoading(false);
    }
  };

  // Generate Adaptive Preview
  const handlePreview = async () => {
    if (!selectedStudentId) {
      setError('يرجى تحديد الطالب أولاً');
      return;
    }
    setError(null);
    setIsPreviewLoading(true);

    try {
      const res: any = await planService.generateAdaptivePlan({
        studentId: selectedStudentId,
        weekStartDate,
        targetPace,
        daysToInclude: selectedDays,
        startSurahNumber,
        startAyahNumber,
        notes,
        saveImmediately: false,
      });

      const planData = res?.dailyTargets ? res : (res?.data || res);
      const targets = Array.isArray(planData?.dailyTargets) ? planData.dailyTargets : [];
      setPreviewTargets(targets);
    } catch (err: any) {
      console.error('Failed to preview adaptive plan:', err);
      setError(err.response?.data?.message || err.message || 'فشل في توليد الخطة التكيفية');
    } finally {
      setIsPreviewLoading(false);
    }
  };

  // Save / Approve Plan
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
      setError(err.response?.data?.message || err.message || 'فشل في اعتماد وحفظ الخطة');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white rounded-3xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#1C4B33] text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-5 h-5 text-[#C28E5C]" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">
                توليد خطة حفظ أسبوعية تكيفية
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                توزيع آلي ذكي لآيات الحفظ الجديد والمراجعة الصغرى والتثبيت بحسب وتيرة الطالب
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

          {/* 1. Student Selection */}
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
                {studentsList.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} {st.halaqahName ? `(${st.halaqahName})` : ''}
                  </option>
                ))}
              </select>
              <BookOpen className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            {currentStudent?.currentLevel && (
              <span className="text-[11px] font-bold text-slate-500 mt-1 inline-block">
                مستوى الطالب: {currentStudent.currentLevel}
              </span>
            )}
          </div>

          {/* AI Advisor Card & Consultation Button */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50/60 to-amber-50 border border-amber-200/90 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-[#C28E5C] text-white flex items-center justify-center shadow-xs shrink-0">
                  <Brain className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                    <span>المستشار التربوي الذكي بالذكاء الاصطناعي (AI)</span>
                    <span className="text-[10px] bg-amber-200/80 text-amber-900 px-1.5 py-0.2 rounded-md font-bold">
                      ذكاء تكيفي
                    </span>
                  </h4>
                  <p className="text-[11px] text-amber-800/90 font-medium">
                    تحليل درجات التسميع السابقة، أخطاء الحفظ والتجويد، ونسبة الحضور لاقتراح الخطة المثلى
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!selectedStudentId || isAiLoading || isSubmitting}
                onClick={handleAIConsultation}
                className="px-4 py-2 rounded-xl bg-[#C28E5C] hover:bg-[#a87444] text-white text-xs font-black transition-all shadow-sm active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap self-start sm:self-center"
              >
                {isAiLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>جاري التحليل الذكي...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                    <span>تشخيص وتوليد بالـ AI ✨</span>
                  </>
                )}
              </button>
            </div>

            {/* AI Diagnosis Result */}
            {aiAdvice && (
              <div className="pt-3 border-t border-amber-200/80 space-y-2.5 animate-in fade-in duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                    <Bot className="w-4 h-4 text-emerald-700" />
                    <span>التركيز الموصى به: {aiAdvice.primaryFocus}</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-black bg-white text-emerald-900 border border-emerald-200 shadow-3xs">
                    سرعة التعلّم: {aiAdvice.learningVelocity === 'HIGH' ? 'سريعة ومتقدمة' : aiAdvice.learningVelocity === 'STRUGGLING' ? 'تحتاج تثبيتاً ودعماً' : 'منتظمة ومستقرة'}
                  </span>
                </div>

                <div className="text-xs space-y-1 bg-white/90 p-3 rounded-xl border border-amber-200/80">
                  <span className="font-black text-[#1C4B33] flex items-center gap-1">
                    <MessageSquareQuote className="w-3.5 h-3.5 text-[#1C4B33]" />
                    توجيه الذكاء الاصطناعي للمحفّظ داخل الحلقة:
                  </span>
                  <p className="leading-relaxed font-medium text-slate-700">{aiAdvice.pedagogicalAdvice}</p>
                </div>

                <div className="text-xs space-y-1 bg-white/90 p-3 rounded-xl border border-amber-200/80">
                  <span className="font-black text-amber-900 flex items-center gap-1">
                    <MessageSquareQuote className="w-3.5 h-3.5 text-[#C28E5C]" />
                    رسالة المتابعة والتشجيع الموجهة لولي الأمر:
                  </span>
                  <p className="leading-relaxed font-medium text-slate-700">{aiAdvice.parentAdvice}</p>
                </div>
              </div>
            )}
          </div>

          {/* 2. Date and Target Pace Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-black text-slate-800 mb-1.5">
                تاريخ بداية الأسبوع (الأحد)
              </label>
              <input
                type="date"
                value={weekStartDate}
                onChange={(e) => setWeekStartDate(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-slate-800 mb-1.5">
                وتيرة الحفظ المستهدفة يومياً
              </label>
              <select
                value={targetPace}
                onChange={(e) => setTargetPace(e.target.value as TargetPace)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33] transition-all cursor-pointer"
              >
                {Object.values(TargetPace).map((pace) => (
                  <option key={pace} value={pace}>
                    {TARGET_PACE_LABELS[pace]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3. Starting Quran Range */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <span className="text-xs font-black text-slate-800 block">
              نقطة انطلاق الحفظ الجديد في هذا الأسبوع
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  السورة الكريمة
                </label>
                <select
                  value={startSurahNumber}
                  onChange={(e) => setStartSurahNumber(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33]"
                >
                  {QURAN_SURAHS.map((s) => (
                    <option key={s.number} value={s.number}>
                      {s.number}. {s.name} ({s.totalAyahs} آية)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  من الآية رقم
                </label>
                <input
                  type="number"
                  min={1}
                  max={286}
                  value={startAyahNumber}
                  onChange={(e) => setStartAyahNumber(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33]"
                />
              </div>
            </div>
          </div>

          {/* 4. Active Study Days */}
          <div>
            <label className="block text-xs font-black text-slate-800 mb-2">
              أيام الدراسة والجلسات في الأسبوع
            </label>
            <div className="flex flex-wrap gap-2">
              {Object.values(DayOfWeek).map((day) => {
                const isSelected = selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-[#1C4B33] text-white border-[#1C4B33] shadow-xs'
                        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {DAY_OF_WEEK_LABELS[day]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Notes */}
          <div>
            <label className="block text-xs font-black text-slate-800 mb-1.5">
              توجيهات المحفّظ / ملاحظات الخطة (اختياري)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: التركيز على أحكام المد المتصل والمنفصل ومراعاة صفات الحروف..."
              className="w-full p-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4B33] transition-all"
            />
          </div>

          {/* 6. Live Preview of Generated Targets */}
          {previewTargets && previewTargets.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-900">
                  معاينة الخطة المقترحة ({previewTargets.length} أيام دراسية)
                </span>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                  تم التوليد التكيفي بنجاح
                </span>
              </div>

              <div className="space-y-2">
                {previewTargets.map((target, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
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
        </div>

        {/* Footer Actions */}
        <div className="p-5 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePreview}
            disabled={isPreviewLoading || isSubmitting}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isPreviewLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
            ) : (
              <Sliders className="w-4 h-4 text-bayan-gold" />
            )}
            <span>معاينة الخطة المقترحة</span>
          </button>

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
              disabled={isSubmitting}
              className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white text-xs sm:text-sm font-black transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>اعتماد وتفعيل الخطة</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
