'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  Repeat,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Loader2,
  Check,
  ArrowLeft,
} from 'lucide-react';
import { TodayPlanTarget, DailyQuranRange } from '../types/student-portal.types';
import { studentPortalService } from '../services/student-portal.service';
import { QuranReaderModal, QuranTargetRange } from './QuranReaderModal';

interface TodayTargetCardProps {
  target: TodayPlanTarget | null;
  onRefresh?: () => void;
}

export const TodayTargetCard: React.FC<TodayTargetCardProps> = ({
  target,
  onRefresh,
}) => {
  const [loading, setLoading] = useState(false);
  const [isReaderOpen, setIsReaderOpen] = useState(false);
  const [readerTarget, setReaderTarget] = useState<QuranTargetRange | null>(null);

  const isCompleted = target?.status === 'COMPLETED';
  const isInitiallyPrepared =
    target?.notes?.includes('[تم التحضير المنزلي من الطالب بنجاح]') || false;
  const [isPrepared, setIsPrepared] = useState(isInitiallyPrepared);

  const openReader = (
    range: DailyQuranRange,
    pillarLabel: string,
    pillarType: 'new' | 'minor' | 'major'
  ) => {
    setReaderTarget({
      surahName: range.surahName,
      surahNumber: range.surahNumber,
      fromAyah: range.fromAyah,
      toAyah: range.toAyah,
      pillarLabel,
      pillarType,
    });
    setIsReaderOpen(true);
  };

  const openGeneralReader = () => {
    const defaultRange =
      target?.newMemorization || target?.minorReview || target?.majorReview;
    if (defaultRange) {
      openReader(
        defaultRange,
        target?.newMemorization
          ? 'الحفظ الجديد'
          : target?.minorReview
          ? 'المراجعة الصغرى'
          : 'المراجعة الكبرى',
        target?.newMemorization ? 'new' : target?.minorReview ? 'minor' : 'major'
      );
    } else {
      setReaderTarget(null);
      setIsReaderOpen(true);
    }
  };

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
      <>
        <div className="bg-white rounded-3xl border border-stone-200/80 p-8 text-center shadow-xs space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center text-2xl mx-auto">
            📖
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-stone-900">
              لا يوجد ورد مجدول لهذا اليوم
            </h3>
            <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
              اليوم استراحة أو بانتظار اعتماد الخطة الأسبوعية. يمكنك استثمار الوقت في تثبيت محفوظك.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setReaderTarget(null);
              setIsReaderOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1C4B33] hover:bg-[#143725] active:scale-95 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#C28E5C]" />
            <span>تصفح المصحف الشريف</span>
          </button>
        </div>

        <QuranReaderModal
          isOpen={isReaderOpen}
          onClose={() => setIsReaderOpen(false)}
          targetRange={readerTarget}
        />
      </>
    );
  }

  const pillars = [
    {
      key: 'new' as const,
      title: 'الحفظ الجديد',
      data: target.newMemorization,
      icon: BookOpen,
      iconColor: 'text-[#1C4B33]',
    },
    {
      key: 'minor' as const,
      title: 'المراجعة الصغرى',
      data: target.minorReview,
      icon: Repeat,
      iconColor: 'text-amber-700',
    },
    {
      key: 'major' as const,
      title: 'المراجعة الكبرى',
      data: target.majorReview,
      icon: ShieldCheck,
      iconColor: 'text-stone-700',
    },
  ];

  return (
    <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs p-6 sm:p-8 space-y-6 [direction:rtl]">
      {/* Target Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-stone-100">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-stone-500 font-medium">
            <span>ورد يوم {target.dayOfWeek}</span>
            <span>•</span>
            <span className="font-semibold text-stone-700">{target.planTitle}</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
            {isCompleted ? 'تم إنجاز ورد اليوم واعتماده' : 'الورد القرآني المطلوب اليوم'}
          </h2>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={openGeneralReader}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] active:scale-95 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#C28E5C]" />
            <span>المصحف الشريف</span>
          </button>
        </div>
      </div>

      {/* Target Pillars (Clean, Restrained Breakdown) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {pillars.map((pillar) => {
          const Icon = pillar.icon;
          const hasData = !!pillar.data;

          return (
            <div
              key={pillar.key}
              className="p-4 rounded-2xl bg-stone-50/80 border border-stone-200/70 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                    <Icon className={`w-3.5 h-3.5 ${pillar.iconColor}`} />
                    <span>{pillar.title}</span>
                  </span>
                  {hasData && (
                    <span className="text-[10px] font-bold text-stone-500">
                      {isCompleted ? 'مُنجز ✓' : 'مطلوب'}
                    </span>
                  )}
                </div>

                {hasData ? (
                  <div>
                    <div className="text-base font-bold text-stone-900">
                      سورة {pillar.data!.surahName}
                    </div>
                    <div className="text-xs text-stone-600 font-medium mt-0.5">
                      الآيات من <span className="font-mono font-bold text-stone-900">{pillar.data!.fromAyah}</span> إلى{' '}
                      <span className="font-mono font-bold text-stone-900">{pillar.data!.toAyah}</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-stone-400 py-2">
                    لا يوجد ورد مقرر في هذا البند اليوم
                  </div>
                )}
              </div>

              {hasData && (
                <button
                  type="button"
                  onClick={() => openReader(pillar.data!, pillar.title, pillar.key)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white hover:bg-stone-100 active:scale-95 text-stone-800 border border-stone-200 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#1C4B33]" />
                  <span>تلاوة من المصحف</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Completion Status OR Ready Toggle */}
      {isCompleted ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/70">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            <div>
              <span className="text-xs sm:text-sm font-bold text-emerald-950 block">
                تم توثيق تسميع ورد اليوم واعتماده رسمياً
              </span>
              <span className="text-xs text-emerald-800">
                بارك الله في حفظك وجهدك.
              </span>
            </div>
          </div>

          {target.score !== null && target.score !== undefined && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-xl border border-emerald-200 text-emerald-900 text-xs font-bold shadow-2xs self-start sm:self-auto">
              <span>درجة التسميع:</span>
              <span className="font-mono text-sm font-black text-emerald-800">{target.score}%</span>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-stone-50 border border-stone-200/70">
          <div className="space-y-0.5">
            <span className="text-xs sm:text-sm font-bold text-stone-900 block">
              هل أتممت قراءة وتثبيت الورد في البيت؟
            </span>
            <span className="text-xs text-stone-500">
              اضغط لتأكيد جاهزيتك للتسميع أمام شيخ الحلقة.
            </span>
          </div>

          <button
            type="button"
            onClick={handleTogglePreparation}
            disabled={loading}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-xs active:scale-95 shrink-0 ${
              isPrepared
                ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                : 'bg-[#1C4B33] hover:bg-[#143725] text-white'
            }`}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري الحفظ...</span>
              </>
            ) : isPrepared ? (
              <>
                <Check className="w-4 h-4" />
                <span>أنا جاهز ومستعد للتسميع في الحلقة ✓</span>
              </>
            ) : (
              <>
                <BookOpen className="w-4 h-4 text-[#C28E5C]" />
                <span>أتممت تحضير الورد وأنا جاهز للتسميع</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Embedded Quran Reader Modal */}
      <QuranReaderModal
        isOpen={isReaderOpen}
        onClose={() => setIsReaderOpen(false)}
        targetRange={readerTarget}
      />
    </div>
  );
};
