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
  Check,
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
        <div className="bg-white rounded-2xl border border-slate-200/70 p-8 sm:p-10 text-center shadow-xs space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-bayan-olive/8 border border-bayan-olive/15 flex items-center justify-center text-3xl mx-auto shadow-2xs">
            📖
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-800">
              لا يوجد ورد مجدول لهذا اليوم
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              اليوم يوم استراحة أو بانتظار اعتماد الشيخ لخطتك الأسبوعية. يمكنك استثمار الوقت في تثبيت ومراجعة ما سبق حفظه!
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setReaderTarget(null);
              setIsReaderOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-bayan-olive hover:bg-bayan-olive-900 active:scale-[0.98] text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-bayan-gold-400" />
            <span>تصفح المصحف الشريف الآن</span>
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

  return (
    <div className="relative bg-white rounded-2xl border border-slate-200/70 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden">
      {/* Top Quranic Accent Bar */}
      <div className="h-1.5 bg-gradient-to-r from-bayan-olive via-bayan-gold to-bayan-olive" />

      <div className="p-6 sm:p-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bayan-olive/8 text-bayan-olive text-xs font-semibold border border-bayan-olive/15">
                <Calendar className="w-3.5 h-3.5 text-bayan-olive" />
                <span>ورد يوم {target.dayOfWeek}</span>
              </span>

              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200/60">
                {target.planTitle}
              </span>

              {isCompleted && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>تم التسميع والإتقان بنجاح</span>
                  {target.score !== null && target.score !== undefined && (
                    <span className="bg-emerald-100 text-emerald-900 px-1.5 py-0.2 rounded font-mono text-[11px] font-bold mr-1">
                      {target.score}%
                    </span>
                  )}
                </span>
              )}
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 pt-1 flex items-center gap-2">
              <span>{isCompleted ? 'مبارك! تم إنجاز ورد اليوم' : 'وردك القرآني لهذا اليوم'}</span>
              <Sparkles className="w-5 h-5 text-bayan-gold-600" />
            </h2>
            <p className="text-xs text-slate-500">
              {isCompleted
                ? 'ما شاء الله وتبارك الرحمن! تم تسميع هذا الورد بنجاح واعتماده رسمياً مع معلم الحلقة. بارك الله في حفظك وزادك نوراً.'
                : 'أخلص النية لله واقرأ وردك بتأنٍ وترتيل متقن لتسمّعه لشيخك في الحلقة بأعلى درجات الإتقان.'}
            </p>
          </div>

          {/* Quick Reader Button & Weekly Completion Badge */}
          <div className="flex items-center gap-3 self-start sm:self-auto flex-wrap">
            <button
              type="button"
              onClick={openGeneralReader}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-bayan-olive hover:bg-bayan-olive-900 active:scale-[0.98] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-bayan-gold-400" />
              <span>المصحف الشريف 📖</span>
            </button>

            <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200/70">
              <div className="text-right">
                <div className="text-xs text-slate-400 font-medium">إنجاز الخطة</div>
                <div className="text-base font-bold font-sans text-bayan-olive leading-tight">
                  {target.completionRate}%
                </div>
              </div>
              <div className="w-8 h-8 rounded-lg bg-bayan-olive/8 text-bayan-olive flex items-center justify-center font-bold">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>

        {/* The 3 Target Pillars (حفظ جديد • مراجعة صغرى • مراجعة كبرى) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Pillar 1: New Memorization */}
          <div className="relative rounded-2xl p-5 bg-white border border-slate-200/80 shadow-xs space-y-3.5 flex flex-col justify-between hover:border-slate-300 transition-all">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-bayan-olive bg-bayan-olive/8 px-3 py-1 rounded-lg">
                  <BookOpen className="w-4 h-4 text-bayan-olive" />
                  <span>الحفظ الجديد</span>
                </span>
                <span className="text-xs font-semibold text-slate-500 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200">
                  {isCompleted ? 'مُتقن ومُنجز ✓' : 'المهمة الأولى'}
                </span>
              </div>

              <div className="pt-1">
                <div className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                  {target.newMemorization?.surahName || 'سورة اليوم'}
                </div>
                {target.newMemorization ? (
                  <div className="text-xs text-slate-600 font-medium mt-1">
                    الآيات من <span className="font-mono text-bayan-olive font-bold">{target.newMemorization.fromAyah}</span> إلى{' '}
                    <span className="font-mono text-bayan-olive font-bold">{target.newMemorization.toAyah}</span>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 font-medium mt-1">لا يوجد حفظ جديد اليوم</div>
                )}
              </div>

              <p className="text-xs text-slate-500 border-t border-slate-100 pt-2.5 leading-relaxed">
                احفظ الآيات بتركيز مع الاستماع للمصحف المرتل وضبط الحركات ومخارج الحروف.
              </p>
            </div>

            {target.newMemorization && (
              <button
                type="button"
                onClick={() => openReader(target.newMemorization!, 'الحفظ الجديد', 'new')}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-bayan-olive hover:bg-bayan-olive-900 active:scale-[0.98] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-bayan-gold-400" />
                <span>{isCompleted ? 'مراجعة وتلاوة الورد 📖' : 'تلاوة وحفظ من المصحف 📖'}</span>
              </button>
            )}
          </div>

          {/* Pillar 2: Minor Review */}
          <div className="relative rounded-2xl p-5 bg-white border border-slate-200/80 shadow-xs space-y-3.5 flex flex-col justify-between hover:border-slate-300 transition-all">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 bg-amber-50 px-3 py-1 rounded-lg border border-amber-200/60">
                  <Repeat className="w-4 h-4 text-bayan-gold-600" />
                  <span>المراجعة الصغرى (القريبة)</span>
                </span>
                <span className="text-xs font-semibold text-slate-500 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200">
                  {isCompleted ? 'مُتقن ومُنجز ✓' : 'تثبيت الحفظ'}
                </span>
              </div>

              <div className="pt-1">
                <div className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                  {target.minorReview?.surahName || 'مراجعة قريبة'}
                </div>
                {target.minorReview ? (
                  <div className="text-xs text-slate-600 font-medium mt-1">
                    الآيات من <span className="font-mono text-amber-900 font-bold">{target.minorReview.fromAyah}</span> إلى{' '}
                    <span className="font-mono text-amber-900 font-bold">{target.minorReview.toAyah}</span>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 font-medium mt-1">لا توجد مراجعة صغرى اليوم</div>
                )}
              </div>

              <p className="text-xs text-slate-500 border-t border-slate-100 pt-2.5 leading-relaxed">
                «تعاهدوا هذا القرآن»، مراجعة الأيام الماضية تمنع تفلت الآيات وتثبتها في الصدر.
              </p>
            </div>

            {target.minorReview && (
              <button
                type="button"
                onClick={() => openReader(target.minorReview!, 'المراجعة الصغرى (القريبة)', 'minor')}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-amber-800 hover:bg-amber-900 active:scale-[0.98] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-200" />
                <span>{isCompleted ? 'مراجعة وتلاوة الورد 📖' : 'تثبيت وتلاوة من المصحف 📖'}</span>
              </button>
            )}
          </div>

          {/* Pillar 3: Major Review */}
          <div className="relative rounded-2xl p-5 bg-white border border-slate-200/80 shadow-xs space-y-3.5 flex flex-col justify-between hover:border-slate-300 transition-all">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 bg-slate-100 px-3 py-1 rounded-lg border border-slate-200/60">
                  <ShieldCheck className="w-4 h-4 text-slate-600" />
                  <span>المراجعة الكبرى (التثبيت)</span>
                </span>
                <span className="text-xs font-semibold text-slate-500 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200">
                  {isCompleted ? 'مُتقن ومُنجز ✓' : 'صيد الإتقان'}
                </span>
              </div>

              <div className="pt-1">
                <div className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                  {target.majorReview?.surahName || 'التثبيت البعيد'}
                </div>
                {target.majorReview ? (
                  <div className="text-xs text-slate-600 font-medium mt-1">
                    الآيات من <span className="font-mono text-slate-800 font-bold">{target.majorReview.fromAyah}</span> إلى{' '}
                    <span className="font-mono text-slate-800 font-bold">{target.majorReview.toAyah}</span>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 font-medium mt-1">لا توجد مراجعة كبرى اليوم</div>
                )}
              </div>

              <p className="text-xs text-slate-500 border-t border-slate-100 pt-2.5 leading-relaxed">
                اقرأ هذا الورد في صلواتك ونوافلك لتشعر بلذة تلاوة كتاب الله عن ظهر قلب.
              </p>
            </div>

            {target.majorReview && (
              <button
                type="button"
                onClick={() => openReader(target.majorReview!, 'المراجعة الكبرى (التثبيت)', 'major')}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-900 active:scale-[0.98] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-slate-200" />
                <span>{isCompleted ? 'مراجعة وتلاوة الورد 📖' : 'مراجعة وتلاوة من المصحف 📖'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Celebration & Verified Status Section OR Interactive Self-Preparation Button */}
        {isCompleted ? (
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-emerald-50/70 p-5 rounded-2xl border border-emerald-200/80 shadow-xs">
            <div className="space-y-1">
              <div className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-bayan-gold-600" />
                <span>ما شاء الله! تم توثيق إنجاز ورد اليوم في سجل الحلقة بنجاح 🌟</span>
              </div>
              <p className="text-xs text-emerald-800">
                أتممت تسميع وردك القرآني بنجاح مع معلم الحلقة وحصلت على اعتماد رسمي في خطتك الأسبوعية.
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
              {target.score !== null && target.score !== undefined && (
                <div className="flex items-center gap-1.5 px-3.5 py-2 bg-white rounded-xl border border-emerald-200 text-emerald-900 shadow-2xs">
                  <span className="text-xs font-semibold text-slate-500">الدرجة:</span>
                  <span className="text-base font-bold font-sans text-emerald-800">{target.score}%</span>
                </div>
              )}
              <div className="px-4 py-2.5 bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-2xs">
                <Check className="w-4 h-4 text-emerald-200" />
                <span>مكتمل ومُعتمد ✓</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/80 p-5 rounded-2xl border border-slate-200/70">
            <div className="space-y-0.5">
              <div className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2">
                <span>هل أنهيت قراءة وتثبيت الورد في البيت؟</span>
                {isPrepared && (
                  <span className="text-emerald-700 font-semibold text-xs bg-emerald-100 px-2 py-0.5 rounded-full">
                    تم التحضير بنجاح ✓
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                اضغط على الزر لتسجيل إنجازك في سجل متابعة الحلقة وإشعار الشيخ بجاهزيتك للتسميع.
              </p>
            </div>

            <button
              type="button"
              onClick={handleTogglePreparation}
              disabled={loading}
              className={`inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-xs active:scale-[0.98] shrink-0 ${
                isPrepared
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white ring-4 ring-emerald-200/60'
                  : 'bg-bayan-olive hover:bg-bayan-olive-900 text-white shadow-emerald-900/10'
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
                  <span>أنا جاهز ومستعد للتسميع في الحلقة بحمد الله 🌿</span>
                </>
              ) : (
                <>
                  <BookOpen className="w-4 h-4" />
                  <span>أتممت تحضير وحفظ وردي اليومي في البيت 🌿</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Embedded Quran Reader Modal */}
      <QuranReaderModal
        isOpen={isReaderOpen}
        onClose={() => setIsReaderOpen(false)}
        targetRange={readerTarget}
      />
    </div>
  );
};
