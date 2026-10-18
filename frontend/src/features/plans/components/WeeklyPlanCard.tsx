'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  WeeklyPlanItem,
  DayOfWeek,
  DailyTargetStatus,
  DAY_OF_WEEK_LABELS,
  TARGET_PACE_LABELS,
  PLAN_STATUS_BADGES,
  PLAN_STATUS_LABELS,
  DAILY_TARGET_STATUS_CONFIG,
} from '../types/plan.types';
import { planService } from '../services/plan.service';
import {
  Calendar,
  CheckCircle2,
  Clock,
  HelpCircle,
  XCircle,
  ExternalLink,
  Sparkles,
  BookOpen,
  User,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Bot,
  Brain,
  MessageSquareQuote,
} from 'lucide-react';

interface WeeklyPlanCardProps {
  plan: WeeklyPlanItem;
  canManage?: boolean;
  onPlanUpdated?: (updatedPlan: WeeklyPlanItem) => void;
  compact?: boolean;
}

export const WeeklyPlanCard: React.FC<WeeklyPlanCardProps> = ({
  plan,
  canManage = false,
  onPlanUpdated,
  compact = false,
}) => {
  const [currentPlan, setCurrentPlan] = useState<WeeklyPlanItem>(plan);
  const [isUpdatingTarget, setIsUpdatingTarget] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState<boolean>(!compact);

  React.useEffect(() => {
    if (plan) {
      setCurrentPlan(plan);
    }
  }, [plan]);

  if (!currentPlan || !Array.isArray(currentPlan.dailyTargets)) {
    return null;
  }

  const dailyTargets = currentPlan.dailyTargets;

  const statusBadge = PLAN_STATUS_BADGES[currentPlan.status] || {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-300',
  };

  const formattedStartDate = new Date(currentPlan.weekStartDate).toLocaleDateString(
    'ar-EG',
    { month: 'short', day: 'numeric' }
  );
  const formattedEndDate = new Date(currentPlan.weekEndDate).toLocaleDateString(
    'ar-EG',
    { month: 'short', day: 'numeric', year: 'numeric' }
  );

  const completionRate = currentPlan.overallCompletionRate ?? 0;
  const rateColor =
    completionRate >= 80
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : completionRate >= 50
      ? 'text-amber-700 bg-amber-50 border-amber-200'
      : 'text-slate-700 bg-slate-50 border-slate-200';

  // Toggle Day Target Status
  const handleStatusChange = async (
    dayOfWeek: DayOfWeek,
    newStatus: DailyTargetStatus
  ) => {
    if (!canManage) return;
    setIsUpdatingTarget(dayOfWeek);

    // Optimistic update
    const previousTargets = [...dailyTargets];
    const updatedTargets = dailyTargets.map((t) =>
      t.dayOfWeek === dayOfWeek ? { ...t, status: newStatus } : t
    );

    // Compute optimistic completion rate
    let completedWeight = 0;
    updatedTargets.forEach((t) => {
      if (t.status === DailyTargetStatus.COMPLETED) completedWeight += 1;
      else if (t.status === DailyTargetStatus.PARTIAL) completedWeight += 0.5;
    });
    const optimisticRate = updatedTargets.length > 0 ? Math.round((completedWeight / updatedTargets.length) * 100) : 0;

    const updatedPlanLocal: WeeklyPlanItem = {
      ...currentPlan,
      dailyTargets: updatedTargets,
      overallCompletionRate: optimisticRate,
    };
    setCurrentPlan(updatedPlanLocal);

    try {
      const planId = currentPlan._id || currentPlan.id || '';
      const serverUpdated = await planService.updateDailyTargetStatus(planId, {
        dayOfWeek,
        status: newStatus,
      });
      setCurrentPlan(serverUpdated);
      if (onPlanUpdated) onPlanUpdated(serverUpdated);
    } catch (err) {
      console.error('Failed to update daily target status:', err);
      // Revert on error
      setCurrentPlan({
        ...currentPlan,
        dailyTargets: previousTargets,
      });
    } finally {
      setIsUpdatingTarget(null);
    }
  };

  const studentName =
    currentPlan.student?.user?.name ||
    (currentPlan.student as any)?.name ||
    'طالب';
  const studentId =
    currentPlan.student?._id || currentPlan.student?.id || '';

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden transition-all">
      {/* Top Header Card */}
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-slate-50/50">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-black text-slate-900">
              {currentPlan.title || 'خطة الحفظ والمراجعة الأسبوعية'}
            </h3>

            {/* Plan Status Badge */}
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-black border ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}
            >
              {PLAN_STATUS_LABELS[currentPlan.status] || currentPlan.status}
            </span>

            {/* Target Pace Badge */}
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#1C4B33]/10 text-[#1C4B33] border border-[#1C4B33]/20">
              {TARGET_PACE_LABELS[currentPlan.targetPace] || currentPlan.targetPace}
            </span>

            {/* AI Recommendation Badge */}
            {currentPlan.aiRecommendation && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-black bg-amber-50 text-amber-900 border border-amber-300">
                <Brain className="w-3.5 h-3.5 text-amber-600" />
                <span>خطة ذكية بالـ AI</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-bayan-gold" />
              <span>الأسبوع: {formattedStartDate} - {formattedEndDate}</span>
            </span>

            {studentId && (
              <>
                <span className="text-slate-300">•</span>
                <Link
                  href={`/dashboard/students/${studentId}`}
                  className="font-bold text-slate-700 hover:text-bayan-olive-800 transition-colors inline-flex items-center gap-1"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{studentName}</span>
                </Link>
              </>
            )}

            {currentPlan.halaqah && (
              <>
                <span className="text-slate-300">•</span>
                <span>الحلقة: {currentPlan.halaqah.name}</span>
              </>
            )}
          </div>
        </div>

        {/* Progress & Expand toggle */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          {/* Completion Rate Pill */}
          <div className={`px-3 py-1.5 rounded-xl border text-xs font-black flex items-center gap-1.5 ${rateColor}`}>
            <Sparkles className="w-3.5 h-3.5" />
            <span>إنجاز الخطة: {completionRate}%</span>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
            title={isExpanded ? 'طي الخطة' : 'توسيع تفاصيل الخطة'}
          >
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Progress Bar Line */}
      <div className="w-full bg-slate-100 h-1.5 overflow-hidden">
        <div
          className="bg-[#1C4B33] h-full transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(0, completionRate))}%` }}
        />
      </div>

      {/* AI Pedagogical Note Callout */}
      {isExpanded && currentPlan.aiRecommendation && (
        <div className="mx-5 sm:mx-6 mt-5 p-4 rounded-2xl bg-gradient-to-r from-amber-50/90 via-orange-50/80 to-amber-50/90 border border-amber-200 text-xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-black text-amber-950 flex items-center gap-1.5">
              <Bot className="w-4 h-4 text-emerald-700" />
              <span>تشخيص وتوجيه المستشار التربوي الذكي (AI):</span>
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black text-amber-900 bg-white/90 px-2.5 py-0.5 rounded-md border border-amber-200 shadow-3xs">
                التركيز: {currentPlan.aiRecommendation.primaryFocus}
              </span>
              {currentPlan.aiRecommendation.learningVelocity && (
                <span className="text-[11px] font-bold text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  سرعة التعلم:{' '}
                  {currentPlan.aiRecommendation.learningVelocity === 'HIGH'
                    ? 'سريعة ومتقدمة'
                    : currentPlan.aiRecommendation.learningVelocity === 'STRUGGLING'
                    ? 'تحتاج دعماً وتثبيتاً'
                    : 'منتظمة ومستقرة'}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-1 bg-white/80 p-3 rounded-xl border border-amber-200/80">
            <span className="font-black text-[#1C4B33] flex items-center gap-1">
              <MessageSquareQuote className="w-3.5 h-3.5 text-[#1C4B33]" />
              توجيه المحفّظ داخل الحلقة:
            </span>
            <p className="text-slate-700 font-medium leading-relaxed">
              {currentPlan.aiRecommendation.pedagogicalAdvice}
            </p>
          </div>

          {currentPlan.aiRecommendation.parentAdvice && (
            <div className="space-y-1 bg-white/80 p-3 rounded-xl border border-amber-200/80">
              <span className="font-black text-amber-900 flex items-center gap-1">
                <MessageSquareQuote className="w-3.5 h-3.5 text-[#C28E5C]" />
                رسالة المتابعة لولي الأمر:
              </span>
              <p className="text-slate-700 font-medium leading-relaxed">
                {currentPlan.aiRecommendation.parentAdvice}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Expanded Daily Targets Grid */}
      {isExpanded && (
        <div className="p-5 sm:p-6 space-y-3.5">
          {dailyTargets.map((target, idx) => {
            const statusConfig =
              DAILY_TARGET_STATUS_CONFIG[target.status] ||
              DAILY_TARGET_STATUS_CONFIG[DailyTargetStatus.PENDING];
            const isTargetPending = isUpdatingTarget === target.dayOfWeek;

            return (
              <div
                key={idx}
                className="p-4 rounded-2xl border border-slate-200/90 hover:border-slate-300 transition-all bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Day Badge & Target Ranges */}
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-xl bg-[#1C4B33] text-white text-xs font-black">
                      {DAY_OF_WEEK_LABELS[target.dayOfWeek]}
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      {new Date(target.date).toLocaleDateString('ar-EG', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    {target.verifiedAt && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                        <span>معتمد</span>
                      </span>
                    )}
                  </div>

                  {/* Range Pills */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {target.newMemorization && (
                      <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 font-black flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-600" />
                        <span>حفظ جديد:</span>
                        <span className="font-sans font-bold">
                          {target.newMemorization.description ||
                            `سورة ${target.newMemorization.surahName} (${target.newMemorization.fromAyah}-${target.newMemorization.toAyah})`}
                        </span>
                      </div>
                    )}

                    {target.minorReview && (
                      <div className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-300 text-blue-950 font-black flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-blue-600" />
                        <span>مراجعة صغرى:</span>
                        <span className="font-sans font-bold">
                          {target.minorReview.description ||
                            `سورة ${target.minorReview.surahName} (${target.minorReview.fromAyah}-${target.minorReview.toAyah})`}
                        </span>
                      </div>
                    )}

                    {target.majorReview && (
                      <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 font-black flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-600" />
                        <span>تثبيت:</span>
                        <span className="font-sans font-bold">
                          {target.majorReview.description}
                        </span>
                      </div>
                    )}
                  </div>

                  {target.notes && (
                    <p className="text-xs text-slate-500 italic pt-0.5">
                      ملاحظة: {target.notes}
                    </p>
                  )}
                </div>

                {/* Status Segmented Buttons */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-2xl border border-slate-200 shrink-0 self-start lg:self-center">
                  {/* COMPLETED */}
                  <button
                    type="button"
                    disabled={!canManage || isTargetPending}
                    onClick={() =>
                      handleStatusChange(
                        target.dayOfWeek,
                        DailyTargetStatus.COMPLETED
                      )
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs transition-all flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed ${
                      target.status === DailyTargetStatus.COMPLETED
                        ? DAILY_TARGET_STATUS_CONFIG[DailyTargetStatus.COMPLETED].activeBtn
                        : 'bg-white text-slate-700 hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>مُنجز</span>
                  </button>

                  {/* PARTIAL */}
                  <button
                    type="button"
                    disabled={!canManage || isTargetPending}
                    onClick={() =>
                      handleStatusChange(
                        target.dayOfWeek,
                        DailyTargetStatus.PARTIAL
                      )
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs transition-all flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed ${
                      target.status === DailyTargetStatus.PARTIAL
                        ? DAILY_TARGET_STATUS_CONFIG[DailyTargetStatus.PARTIAL].activeBtn
                        : 'bg-white text-slate-700 hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <span>جزئي</span>
                  </button>

                  {/* MISSED */}
                  <button
                    type="button"
                    disabled={!canManage || isTargetPending}
                    onClick={() =>
                      handleStatusChange(
                        target.dayOfWeek,
                        DailyTargetStatus.MISSED
                      )
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs transition-all flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed ${
                      target.status === DailyTargetStatus.MISSED
                        ? DAILY_TARGET_STATUS_CONFIG[DailyTargetStatus.MISSED].activeBtn
                        : 'bg-white text-slate-700 hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5 text-rose-600" />
                    <span>فائت</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
