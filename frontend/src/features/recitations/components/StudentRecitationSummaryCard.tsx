'use client';

import React from 'react';
import {
  StudentRecitationSummary,
  RECITATION_TYPE_LABELS,
  RECITATION_RATING_BADGES,
} from '../types/recitation.types';
import {
  Award,
  BookOpen,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  Clock,
  Sparkles,
  Flame,
} from 'lucide-react';

interface StudentRecitationSummaryCardProps {
  summary: StudentRecitationSummary | null;
  isLoading?: boolean;
}

export const StudentRecitationSummaryCard: React.FC<StudentRecitationSummaryCardProps> = ({
  summary,
  isLoading = false,
}) => {
  if (isLoading) {
    return (
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-2xs animate-pulse space-y-4">
        <div className="h-4 bg-slate-100 rounded w-1/3" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-slate-50 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!summary || summary.totalSessions === 0) {
    return null;
  }

  const latest = summary.latestSession;

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-2xs space-y-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-bayan-olive-50 text-bayan-olive-900 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">
              ملخص الأداء التراكمي في التسميع
            </h3>
            <p className="text-xs text-slate-400">
              إحصائيات الإتقان ونسب الأخطاء بناءً على {summary.totalSessions} جلسة تسميع
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500">نسبة الاجتياز:</span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
            {summary.passRate}%
          </span>
        </div>
      </div>

      {/* 4 بطاقات إحصائية */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {/* البطاقة 1: متوسط الدرجات */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
          <span className="text-[11px] font-bold text-slate-500 block">
            متوسط الدرجات العام
          </span>
          <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
            {summary.averageScore}%
          </div>
          <div className="text-[10px] text-slate-400">
            {summary.passedSessions} من {summary.totalSessions} جلسة ناجحة
          </div>
        </div>

        {/* البطاقة 2: أخطاء الحفظ */}
        <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-200/70 space-y-1">
          <span className="text-[11px] font-bold text-rose-800 block">
            إجمالي أخطاء الحفظ
          </span>
          <div className="text-2xl font-black text-rose-900 font-mono tracking-tight">
            {summary.totalMemorizationMistakes}
          </div>
          <div className="text-[10px] text-rose-700/80">
            معدل{' '}
            {(summary.totalMemorizationMistakes / summary.totalSessions).toFixed(1)}{' '}
            خطأ/جلسة
          </div>
        </div>

        {/* البطاقة 3: أخطاء التجويد */}
        <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/70 space-y-1">
          <span className="text-[11px] font-bold text-amber-800 block">
            إجمالي أخطاء التجويد
          </span>
          <div className="text-2xl font-black text-amber-900 font-mono tracking-tight">
            {summary.totalTajweedMistakes}
          </div>
          <div className="text-[10px] text-amber-700/80">
            معدل {(summary.totalTajweedMistakes / summary.totalSessions).toFixed(1)}{' '}
            خطأ/جلسة
          </div>
        </div>

        {/* البطاقة 4: الجديد مقابل المراجعة */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
          <span className="text-[11px] font-bold text-slate-500 block">
            توزيع الجلسات
          </span>
          <div className="text-xs font-bold text-slate-800 pt-1 space-y-0.5">
            <div className="flex justify-between">
              <span className="text-slate-500">حفظ جديد:</span>
              <span className="font-mono font-black text-bayan-olive">
                {summary.newMemorizationCount}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">مراجعة وتثبيت:</span>
              <span className="font-mono font-black text-bayan-gold">
                {summary.reviewCount}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* شريط آخر جلسة */}
      {latest && (
        <div className="p-3.5 rounded-2xl bg-bayan-olive-50/60 border border-bayan-olive-200/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-bayan-olive shrink-0" />
            <span className="font-bold text-slate-800">
              آخر تسميع: سورة {latest.fromSurah} ({latest.fromAyah}) إلى{' '}
              {latest.toSurah} ({latest.toAyah})
            </span>
          </div>

          <div className="flex items-center gap-2 font-mono">
            <span className="text-slate-500 text-[11px]">
              {new Date(latest.sessionDate).toLocaleDateString('ar-EG')}
            </span>
            <span className="px-2 py-0.5 rounded-md font-black bg-white text-bayan-olive border border-bayan-olive-200">
              {latest.score}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
