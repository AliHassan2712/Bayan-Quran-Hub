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
  Flame,
  ArrowLeft,
  Volume2,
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
        <div className="bg-gradient-to-br from-emerald-50/50 via-white to-amber-50/30 rounded-3xl border border-slate-200/90 p-8 sm:p-10 text-center shadow-xs">
          <div className="w-16 h-16 rounded-3xl bg-emerald-100/70 border border-emerald-200 flex items-center justify-center text-3xl mx-auto mb-4 shadow-xs">
            📖
          </div>
          <h3 className="text-lg font-black text-slate-800 mb-1">
            لا يوجد ورد مجدول لهذا اليوم
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed mb-4">
            اليوم يوم استراحة أو بانتظار اعتماد الشيخ لخطتك الأسبوعية. يمكنك استثمار الوقت في تثبيت ومراجعة ما سبق حفظه!
          </p>
          <button
            type="button"
            onClick={() => {
              setReaderTarget(null);
              setIsReaderOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white text-xs sm:text-sm font-black rounded-xl shadow-xs hover:shadow transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-amber-300" />
            <span>تصفح المصحف الشريف الآن 📖</span>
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
    <div className="relative bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all overflow-hidden">
      {/* Top Quranic Accent Bar */}
      <div className="h-2 bg-gradient-to-r from-emerald-700 via-amber-400 to-emerald-700" />

      <div className="p-6 sm:p-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100/80 text-emerald-900 text-xs font-black shadow-2xs">
                <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                <span>ورد يوم {target.dayOfWeek}</span>
              </span>

              <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-100/70 text-amber-900 border border-amber-200/60 shadow-2xs">
                {target.planTitle}
              </span>

              {isCompleted && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-700 text-white text-xs font-black shadow-xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
                  <span>تم التسميع والإتقان بنجاح ✓</span>
                  {target.score !== null && target.score !== undefined && (
                    <span className="bg-white/20 px-1.5 py-0.2 rounded font-mono text-[11px] font-black mr-1">
                      {target.score}%
                    </span>
                  )}
                </span>
              )}
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-slate-900 pt-1 flex items-center gap-2">
              <span>{isCompleted ? 'مُبَارَكٌ! تَمَّ إِنْجَازُ وِرْدِ اليَوْمِ' : 'وِرْدُكَ القُرْآنِيُّ لِهَذَا اليَوْمِ'}</span>
              <Sparkles className="w-5 h-5 text-amber-500 fill-amber-400" />
            </h2>
            <p className="text-xs text-slate-500">
              {isCompleted
                ? '🎉 ما شاء الله وتبارك الرحمن! تم تسميع هذا الورد بنجاح واعتماده رسمياً مع معلم الحلقة. بارك الله في حفظك وزادك نوراً.'
                : 'أخلص النية لله واقرأ وردك بتأنٍ وترتيل متقن لتسمّعه لشيخك في الحلقة بأعلى درجات الإتقان'}
            </p>
          </div>

          {/* Quick Reader Button & Weekly Completion Badge */}
          <div className="flex items-center gap-3 self-start sm:self-auto flex-wrap">
            <button
              type="button"
              onClick={openGeneralReader}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-black transition-all shadow-xs hover:shadow active:scale-95 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-amber-300" />
              <span>المصحف الشريف 📖</span>
            </button>

            <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-2xl border border-slate-200/80">
              <div className="text-right">
                <div className="text-[11px] font-bold text-slate-400">إنجاز الخطة</div>
                <div className="text-base font-black font-mono text-emerald-800 leading-tight">
                  {target.completionRate}%
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-emerald-100/80 text-emerald-800 flex items-center justify-center font-black">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              </div>
            </div>
          </div>
        </div>

        {/* The 3 Target Pillars (حفظ جديد • مراجعة صغرى • مراجعة كبرى) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Pillar 1: New Memorization */}
          <div className="relative rounded-2xl p-5 bg-gradient-to-b from-emerald-50/70 via-white to-emerald-50/30 border border-emerald-200/90 shadow-2xs space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-900 bg-emerald-100/90 px-3 py-1 rounded-xl">
                  <BookOpen className="w-4 h-4 text-emerald-700" />
                  <span>الحفظ الجديد</span>
                </span>
                <span className="text-[11px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-md border border-emerald-200">
                  {isCompleted ? 'مُتقن ومُنجز ✓' : 'المهمة الأولى 🌟'}
                </span>
              </div>

              <div className="pt-1">
                <div className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  {target.newMemorization?.surahName || 'سورة اليوم'}
                </div>
                {target.newMemorization ? (
                  <div className="text-xs text-slate-600 font-bold mt-1">
                    الآيات من <span className="font-mono text-emerald-800 font-black">{target.newMemorization.fromAyah}</span> إلى{' '}
                    <span className="font-mono text-emerald-800 font-black">{target.newMemorization.toAyah}</span>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 font-medium mt-1">لا يوجد حفظ جديد اليوم</div>
                )}
              </div>

              <p className="text-[11px] text-slate-500 border-t border-emerald-100 pt-2 leading-relaxed">
                احفظ الآيات بتركيز مع الاستماع للمصحف المرتل وضبط الحركات ومخارج الحروف.
              </p>
            </div>

            {target.newMemorization && (
              <button
                type="button"
                onClick={() => openReader(target.newMemorization!, 'الحفظ الجديد', 'new')}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-black shadow-xs hover:shadow transition-all cursor-pointer active:scale-95"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-300" />
                <span>{isCompleted ? 'مراجعة وتلاوة الورد 📖' : 'تلاوة وحفظ من المصحف 📖'}</span>
              </button>
            )}
          </div>

          {/* Pillar 2: Minor Review */}
          <div className="relative rounded-2xl p-5 bg-gradient-to-b from-amber-50/70 via-white to-amber-50/30 border border-amber-200/90 shadow-2xs space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-amber-900 bg-amber-100/90 px-3 py-1 rounded-xl">
                  <Repeat className="w-4 h-4 text-amber-700" />
                  <span>المراجعة الصغرى (القريبة)</span>
                </span>
                <span className="text-[11px] font-bold text-amber-700 bg-white px-2 py-0.5 rounded-md border border-amber-200">
                  {isCompleted ? 'مُتقن ومُنجز ✓' : 'تثبيت الحفظ'}
                </span>
              </div>

              <div className="pt-1">
                <div className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  {target.minorReview?.surahName || 'مراجعة قريبة'}
                </div>
                {target.minorReview ? (
                  <div className="text-xs text-slate-600 font-bold mt-1">
                    الآيات من <span className="font-mono text-amber-800 font-black">{target.minorReview.fromAyah}</span> إلى{' '}
                    <span className="font-mono text-amber-800 font-black">{target.minorReview.toAyah}</span>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 font-medium mt-1">لا توجد مراجعة صغرى اليوم</div>
                )}
              </div>

              <p className="text-[11px] text-slate-500 border-t border-amber-100 pt-2 leading-relaxed">
                «تعاهدوا هذا القرآن»، مراجعة الأيام الماضية تمنع تفلت الآيات وتثبتها في الصدر.
              </p>
            </div>

            {target.minorReview && (
              <button
                type="button"
                onClick={() => openReader(target.minorReview!, 'المراجعة الصغرى (القريبة)', 'minor')}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-black shadow-xs hover:shadow transition-all cursor-pointer active:scale-95"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-200" />
                <span>{isCompleted ? 'مراجعة وتلاوة الورد 📖' : 'تثبيت وتلاوة من المصحف 📖'}</span>
              </button>
            )}
          </div>

          {/* Pillar 3: Major Review */}
          <div className="relative rounded-2xl p-5 bg-gradient-to-b from-blue-50/70 via-white to-blue-50/30 border border-blue-200/90 shadow-2xs space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-blue-900 bg-blue-100/90 px-3 py-1 rounded-xl">
                  <ShieldCheck className="w-4 h-4 text-blue-700" />
                  <span>المراجعة الكبرى (التثبيت)</span>
                </span>
                <span className="text-[11px] font-bold text-blue-700 bg-white px-2 py-0.5 rounded-md border border-blue-200">
                  {isCompleted ? 'مُتقن ومُنجز ✓' : 'صيد الإتقان'}
                </span>
              </div>

              <div className="pt-1">
                <div className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  {target.majorReview?.surahName || 'التثبيت البعيد'}
                </div>
                {target.majorReview ? (
                  <div className="text-xs text-slate-600 font-bold mt-1">
                    الآيات من <span className="font-mono text-blue-800 font-black">{target.majorReview.fromAyah}</span> إلى{' '}
                    <span className="font-mono text-blue-800 font-black">{target.majorReview.toAyah}</span>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 font-medium mt-1">لا توجد مراجعة كبرى اليوم</div>
                )}
              </div>

              <p className="text-[11px] text-slate-500 border-t border-blue-100 pt-2 leading-relaxed">
                اقرأ هذا الورد في صلواتك ونوافلك لتشعر بلذة تلاوة كتاب الله عن ظهر قلب.
              </p>
            </div>

            {target.majorReview && (
              <button
                type="button"
                onClick={() => openReader(target.majorReview!, 'المراجعة الكبرى (التثبيت)', 'major')}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-black shadow-xs hover:shadow transition-all cursor-pointer active:scale-95"
              >
                <BookOpen className="w-3.5 h-3.5 text-blue-200" />
                <span>{isCompleted ? 'مراجعة وتلاوة الورد 📖' : 'مراجعة وتلاوة من المصحف 📖'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Celebration & Verified Status Section OR Interactive Self-Preparation Button */}
        {isCompleted ? (
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-emerald-100/80 via-emerald-50 to-teal-50 p-5 rounded-2xl border border-emerald-300/80 shadow-2xs">
            <div className="space-y-1">
              <div className="text-sm font-black text-emerald-950 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500 fill-amber-400 shrink-0" />
                <span>ما شاء الله! تم توثيق إنجاز ورد اليوم في سجل الحلقة بنجاح 🌟</span>
              </div>
              <p className="text-xs text-emerald-800">
                أتممت تسميع وردك القرآني بنجاح مع معلم الحلقة وحصلت على اعتماد رسمي في خطتك الأسبوعية.
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
              {target.score !== null && target.score !== undefined && (
                <div className="flex items-center gap-1.5 px-3.5 py-2 bg-white rounded-xl border border-emerald-200 text-emerald-900 shadow-2xs">
                  <span className="text-xs font-bold text-slate-500">الدرجة:</span>
                  <span className="text-base font-black font-mono text-emerald-800">{target.score}%</span>
                </div>
              )}
              <div className="px-4 py-2.5 bg-emerald-800 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-2xs">
                <Check className="w-4 h-4 text-amber-300 stroke-3" />
                <span>مكتمل ومُعتمد ✓</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/80 p-5 rounded-2xl border border-slate-200/80">
            <div className="space-y-0.5">
              <div className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2">
                <span>هل أنهيت قراءة وتثبيت الورد في البيت؟</span>
                {isPrepared && (
                  <span className="text-emerald-700 font-bold text-xs bg-emerald-100 px-2 py-0.5 rounded-full">
                    تم التحضير بنجاح ✓
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                اضغط على الزر لتسجيل إنجازك في سجل متابعة الحلقة وإشعار الشيخ بجاهزيتك للتسميع
              </p>
            </div>

            <button
              type="button"
              onClick={handleTogglePreparation}
              disabled={loading}
              className={`inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-black transition-all cursor-pointer shadow-md active:scale-95 shrink-0 ${
                isPrepared
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white ring-4 ring-emerald-200/60'
                  : 'bg-gradient-to-r from-emerald-800 to-bayan-olive hover:bg-emerald-900 text-white shadow-emerald-900/20'
              }`}
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>جاري الحفظ...</span>
                </>
              ) : isPrepared ? (
                <>
                  <Check className="w-5 h-5 stroke-3" />
                  <span>أنا جاهز ومستعد للتسميع في الحلقة بحمد الله 🌿</span>
                </>
              ) : (
                <>
                  <BookOpen className="w-5 h-5" />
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

