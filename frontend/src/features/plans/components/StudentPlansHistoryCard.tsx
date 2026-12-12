'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  WeeklyPlanItem,
  PLAN_STATUS_BADGES,
  PLAN_STATUS_LABELS,
  TARGET_PACE_LABELS,
  DAY_OF_WEEK_LABELS,
  DAILY_TARGET_STATUS_CONFIG,
} from '../types/plan.types';
import { planService } from '../services/plan.service';
import {
  History,
  Calendar,
  Sparkles,
  Bot,
  Brain,
  CheckCircle2,
  Clock,
  BookOpen,
  GraduationCap,
  Loader2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Eye,
  X,
} from 'lucide-react';

interface StudentPlansHistoryCardProps {
  studentId: string;
  studentName?: string;
}

export const StudentPlansHistoryCard: React.FC<StudentPlansHistoryCardProps> = ({
  studentId,
  studentName = 'الطالب',
}) => {
  const [plans, setPlans] = useState<WeeklyPlanItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlanDetail, setSelectedPlanDetail] = useState<WeeklyPlanItem | null>(null);
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    if (!studentId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await planService.getStudentPlansHistory(studentId, { limit: 20 });
      setPlans(res.plans || []);
    } catch (err: any) {
      console.error('Failed to load student plans history:', err);
      setError('تعذر استرجاع الأرشيف التراكمي لخطط الطالب');
    } finally {
      setIsLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const toggleExpand = (planId: string) => {
    setExpandedPlanId((prev) => (prev === planId ? null : planId));
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-2xs space-y-5">
      {/* الترويسة */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-900 flex items-center justify-center border border-amber-200/80 shadow-2xs">
            <History className="w-5 h-5 text-[#C28E5C]" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <span>الأرشيف والسجل التراكمي للخطط الأسبوعية</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {plans.length} خطة سابقة
              </span>
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              سجل دائم ومحفوظ لجميع أسابيع الحفظ ينتقل مع الطالب في أي حلقة يُسجّل بها
            </p>
          </div>
        </div>
      </div>

      {/* حالة التحميل */}
      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center space-y-2 text-slate-400">
          <Loader2 className="w-7 h-7 animate-spin text-bayan-olive" />
          <span className="text-xs font-bold">جاري استرجاع سجل الخطط التراكمي...</span>
        </div>
      ) : error ? (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      ) : plans.length === 0 ? (
        <div className="py-10 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto border border-slate-200">
            <Calendar className="w-6 h-6" />
          </div>
          <p className="text-xs font-bold text-slate-700">لا يوجد سجل خطط أسبوعية سابقة للطالب</p>
          <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
            ستُحفظ جميع الخطط التكيفية المعتمدة هنا تلقائياً أسبوعاً بأسبوع لتشكل سجلاً انتقالياً مستمراً مع الطالب.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {plans.map((plan, index) => {
            const planId = plan._id || plan.id || `plan-${index}`;
            const statusBadge = PLAN_STATUS_BADGES[plan.status] || {
              bg: 'bg-slate-100',
              text: 'text-slate-800',
              border: 'border-slate-300',
            };
            const completion = plan.overallCompletionRate ?? 0;
            const isExpanded = expandedPlanId === planId;

            const startDate = new Date(plan.weekStartDate).toLocaleDateString('ar-EG', {
              month: 'short',
              day: 'numeric',
            });
            const endDate = new Date(plan.weekEndDate).toLocaleDateString('ar-EG', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });

            return (
              <div
                key={planId}
                className="rounded-2xl border border-slate-200/90 overflow-hidden bg-slate-50/50 hover:bg-white transition-all shadow-3xs"
              >
                {/* الصف الرئيسي */}
                <div className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-black text-slate-900">
                        {plan.title || 'خطة الحفظ الأسبوعية'}
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black border ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}
                      >
                        {PLAN_STATUS_LABELS[plan.status] || plan.status}
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#1C4B33]/10 text-[#1C4B33]">
                        {TARGET_PACE_LABELS[plan.targetPace] || plan.targetPace}
                      </span>
                      {plan.aiRecommendation && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-50 text-amber-900 border border-amber-300">
                          <Brain className="w-3 h-3 text-amber-600" />
                          <span>توليد ذكي (AI)</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-bayan-gold" />
                        <span>الأسبوع: {startDate} - {endDate}</span>
                      </span>
                      {plan.halaqah && (
                        <>
                          <span className="text-slate-300">•</span>
                          <span className="flex items-center gap-1 text-slate-700 font-bold">
                            <BookOpen className="w-3.5 h-3.5 text-[#1C4B33]" />
                            <span>الحلقة: {plan.halaqah.name}</span>
                          </span>
                        </>
                      )}
                      {plan.teacher && (
                        <>
                          <span className="text-slate-300">•</span>
                          <span className="flex items-center gap-1">
                            <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                            <span>المحفّظ: {plan.teacher.name}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* شارة نسبة الإنجاز والإجراءات */}
                  <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <span className="text-xs font-black text-slate-900 block font-mono">
                          {completion}%
                        </span>
                        <span className="text-[10px] text-slate-400 block font-medium">نسبة الإنجاز</span>
                      </div>
                      <div className="w-16 bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            completion >= 80 ? 'bg-emerald-600' : completion >= 50 ? 'bg-amber-500' : 'bg-slate-400'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(0, completion))}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpand(planId)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isExpanded ? 'إخفاء الأوراد' : 'تفاصيل الأوراد'}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* الأهداف اليومية وتوجيهات الذكاء الاصطناعي القابلة للطي */}
                {isExpanded && (
                  <div className="border-t border-slate-200 p-4 bg-white space-y-4 animate-in fade-in duration-200">
                    {/* توجيهات الذكاء الاصطناعي إن وجدت */}
                    {plan.aiRecommendation && (
                      <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-50 via-orange-50/50 to-amber-50 border border-amber-200 text-xs space-y-1.5">
                        <div className="flex items-center justify-between font-black text-amber-950">
                          <span className="flex items-center gap-1.5">
                            <Bot className="w-4 h-4 text-emerald-700" />
                            <span>توجيه المستشار الذكي المعتمد لهذا الأسبوع:</span>
                          </span>
                          <span className="text-[11px] font-bold bg-white px-2 py-0.5 rounded border border-amber-200">
                            {plan.aiRecommendation.primaryFocus}
                          </span>
                        </div>
                        {plan.aiRecommendation.pedagogicalAdvice && (
                          <p className="text-slate-700 leading-relaxed font-medium">
                            {plan.aiRecommendation.pedagogicalAdvice}
                          </p>
                        )}
                      </div>
                    )}

                    {/* قائمة الأهداف اليومية */}
                    <div className="space-y-2">
                      <span className="text-xs font-black text-slate-800 block">
                        أوراد الأيام المسجلة في هذا الأسبوع:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {plan.dailyTargets.map((target, tIdx) => {
                          const statusCfg = DAILY_TARGET_STATUS_CONFIG[target.status] || {
                            label: target.status,
                            bg: 'bg-slate-100',
                            text: 'text-slate-700',
                            border: 'border-slate-300',
                          };

                          return (
                            <div
                              key={tIdx}
                              className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-black text-slate-800">
                                  {DAY_OF_WEEK_LABELS[target.dayOfWeek] || target.dayOfWeek}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                                >
                                  {statusCfg.label}
                                </span>
                              </div>

                              {target.newMemorization && (
                                <p className="text-emerald-900 font-bold text-[11px]">
                                  🟢 حفظ: {target.newMemorization.description}
                                </p>
                              )}
                              {target.minorReview && (
                                <p className="text-blue-900 font-medium text-[11px]">
                                  🔵 مراجعة: {target.minorReview.description}
                                </p>
                              )}
                              {target.majorReview && (
                                <p className="text-amber-900 font-medium text-[11px]">
                                  🟡 تثبيت: {target.majorReview.description}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
