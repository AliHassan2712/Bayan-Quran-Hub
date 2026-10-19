'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  Repeat,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { TodayPlanTarget } from '../types/student-portal.types';
import { studentPortalService } from '../services/student-portal.service';

interface TodayTargetCardProps {
  target: TodayPlanTarget | null;
  onRefresh?: () => void;
}

export const TodayTargetCard: React.FC<TodayTargetCardProps> = ({
  target,
  onRefresh,
}) => {
  const [loading, setLoading] = useState(false);
  const isInitiallyPrepared =
    target?.notes?.includes('[تم التحضير المنزلي من الطالب بنجاح]') || false;
  const [isPrepared, setIsPrepared] = useState(isInitiallyPrepared);

  const handleTogglePreparation = async () => {
    if (!target?.planId || !target?.dayOfWeek) return;

    setLoading(true);
    const newStatus = !isPrepared;
    try {
      await studentPortalService.toggleSelfPreparation(
        target.planId,
        target.dayOfWeek,
        newStatus
      );
      setIsPrepared(newStatus);
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('Failed to toggle preparation:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!target) {
    return (
      <div className="bg-[#FAF7F2] rounded-3xl border border-stone-200/90 p-8 text-center shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-white border border-[#C28E5C]/30 flex items-center justify-center text-2xl mx-auto mb-3 shadow-2xs">
          📖
        </div>
        <h3 className="text-base font-black text-stone-800 mb-1">
          لا يوجد ورد مجدول لهذا اليوم
        </h3>
        <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
          اليوم يوم استراحة أو بانتظار اعتماد المحفظ لخطتك الأسبوعية. يمكنك استثمار الوقت في تثبيت ما سبق حفظه!
        </p>
      </div>
    );
  }

  return (
    <div className="bg-linear-to-b from-[#FCFAF7] to-[#F7F2E9] rounded-3xl border border-[#C28E5C]/35 p-6 sm:p-7 shadow-xs relative overflow-hidden">
      {/* Top Quranic Border Accent */}
      <div className="absolute top-0 right-0 left-0 h-1.5 bg-linear-to-r from-[#1C4B33] via-[#C28E5C] to-[#1C4B33]" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="w-2.5 h-2.5 rounded-full bg-[#C28E5C] animate-pulse" />
            <h2 className="text-lg sm:text-xl font-black text-[#1C4B33]">
              ورد اليوم القرآني المطلوب
            </h2>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#1C4B33] text-[#F5DEB3] shadow-2xs">
              {target.dayOfWeek}
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-1.5 flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-[#C28E5C]" />
            <span>{target.planTitle}</span>
            <span>•</span>
            <span>نسبة إنجاز الأسبوع: <strong className="text-[#1C4B33] font-mono">{target.completionRate}%</strong></span>
          </p>
        </div>

        {/* Self Preparation Button */}
        <button
          type="button"
          onClick={handleTogglePreparation}
          disabled={loading}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer shadow-md active:scale-98 ${
            isPrepared
              ? 'bg-[#1C4B33] text-white hover:bg-[#153826] ring-2 ring-[#C28E5C]/40'
              : 'bg-white text-[#1C4B33] hover:bg-[#FAF5EB] border border-[#C28E5C]/40'
          }`}
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#C28E5C]" />
          ) : isPrepared ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
              <span>أتممت التحضير المنزلي بنجاح! 🌟</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-[#C28E5C]" />
              <span>تأكيد التحضير المنزلي قبل الحلقة</span>
            </>
          )}
        </button>
      </div>

      {/* 3 Quran Target Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. New Memorization */}
        <div className="rounded-2xl p-4.5 bg-white border border-[#C28E5C]/35 shadow-2xs">
          <div className="flex items-center gap-2 text-[#8A633B] text-xs font-bold mb-2">
            <div className="w-6 h-6 rounded-lg bg-[#FAF5EB] border border-[#C28E5C]/30 flex items-center justify-center">
              <BookOpen className="w-3.5 h-3.5 text-[#C28E5C]" />
            </div>
            <span>الحفظ الجديد (المطلوب اليوم)</span>
          </div>

          {target.newMemorization ? (
            <div>
              <div className="text-base sm:text-lg font-black text-[#1C4B33]">
                {target.newMemorization.surahName}
              </div>
              <div className="text-xs font-bold text-[#8A633B] mt-1.5 bg-[#FAF5EB] inline-block px-3 py-1 rounded-lg border border-[#C28E5C]/25">
                الآيات {target.newMemorization.fromAyah} إلى{' '}
                {target.newMemorization.toAyah}
              </div>
              {target.newMemorization.description && (
                <p className="text-xs text-stone-700 font-medium mt-2">
                  {target.newMemorization.description}
                </p>
              )}
            </div>
          ) : (
            <div className="text-xs text-stone-600 font-semibold mt-2">لا يوجد حفظ جديد اليوم</div>
          )}
        </div>

        {/* 2. Minor Review */}
        <div className="rounded-2xl p-4.5 bg-white border border-stone-200/90 shadow-2xs">
          <div className="flex items-center gap-2 text-stone-800 text-xs font-bold mb-2">
            <div className="w-6 h-6 rounded-lg bg-[#EBF5EE] border border-[#1C4B33]/20 flex items-center justify-center">
              <Repeat className="w-3.5 h-3.5 text-[#1C4B33]" />
            </div>
            <span>المراجعة الصغرى (القريبة)</span>
          </div>

          {target.minorReview ? (
            <div>
              <div className="text-base sm:text-lg font-black text-stone-900">
                {target.minorReview.surahName}
              </div>
              <div className="text-xs font-bold text-[#1C4B33] mt-1.5 bg-[#EBF5EE] inline-block px-3 py-1 rounded-lg border border-[#1C4B33]/20">
                الآيات {target.minorReview.fromAyah} إلى{' '}
                {target.minorReview.toAyah}
              </div>
              {target.minorReview.description && (
                <p className="text-xs text-stone-700 font-medium mt-2">
                  {target.minorReview.description}
                </p>
              )}
            </div>
          ) : (
            <div className="text-xs text-stone-600 font-semibold mt-2">لا توجد مراجعة صغرى مجدولة</div>
          )}
        </div>

        {/* 3. Major Review */}
        <div className="rounded-2xl p-4.5 bg-white border border-stone-200/90 shadow-2xs">
          <div className="flex items-center gap-2 text-stone-800 text-xs font-bold mb-2">
            <div className="w-6 h-6 rounded-lg bg-[#FAF5EB] border border-[#C28E5C]/25 flex items-center justify-center">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C28E5C]" />
            </div>
            <span>التثبيت والمراجعة الكبرى</span>
          </div>

          {target.majorReview ? (
            <div>
              <div className="text-base sm:text-lg font-black text-stone-900">
                {target.majorReview.surahName}
              </div>
              <div className="text-xs font-bold text-stone-900 mt-1.5 bg-[#FAF7F2] inline-block px-3 py-1 rounded-lg border border-stone-200">
                الآيات {target.majorReview.fromAyah} إلى{' '}
                {target.majorReview.toAyah}
              </div>
              {target.majorReview.description && (
                <p className="text-xs text-stone-700 font-medium mt-2">
                  {target.majorReview.description}
                </p>
              )}
            </div>
          ) : (
            <div className="text-xs text-stone-600 font-semibold mt-2">تثبيت حر لما سبق حفظه</div>
          )}
        </div>
      </div>
    </div>
  );
};
