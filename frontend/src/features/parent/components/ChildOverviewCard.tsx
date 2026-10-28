'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  Award,
  Sparkles,
  KeyRound,
  CalendarX,
  AlertTriangle,
  UserCheck,
  GraduationCap,
  Loader2,
  Phone,
  Star,
  Compass,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react';
import { EnrichedChild } from '../types/parent.types';
import { QuickPinModal } from './QuickPinModal';
import { AbsenceExcuseModal } from './AbsenceExcuseModal';
import { parentService } from '../services/parent.service';
import { formatStudentQuranLevel, getJuzDisplayName, formatMemorizedCount } from '@/shared';

interface ChildOverviewCardProps {
  child: EnrichedChild;
  onRefresh?: () => void;
}

export const ChildOverviewCard: React.FC<ChildOverviewCardProps> = ({
  child,
  onRefresh,
}) => {
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isExcuseModalOpen, setIsExcuseModalOpen] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  const studentName = child.user?.name || 'الابن';
  const halaqahName = child.currentHalaqah?.name || 'حلقة عامة';
  const teacherName = child.currentHalaqah?.teacher?.name || 'الشيخ المحفّظ';
  const teacherPhone = child.currentHalaqah?.teacher?.phone;
  const isFemale = child.gender === 'FEMALE';
  const memorizedJuz = child.memorizedJuzCount || 0;
  const memorizedPercentage = Math.min(100, Math.round((memorizedJuz / 30) * 100));

  // Attendance score assessment
  const attendanceRate = child.attendanceMetrics?.attendanceRate ?? 100;
  const attendanceStatus =
    attendanceRate >= 90
      ? { text: 'ممتاز ومنتظم جداً', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' }
      : attendanceRate >= 80
      ? { text: 'جيد ومواظب', color: 'text-blue-700 bg-blue-50 border-blue-200' }
      : { text: 'يحتاج لمزيد من المتابعة', color: 'text-amber-700 bg-amber-50 border-amber-200' };

  // Last session recitation assessment
  const lastSession = child.recitationMetrics?.lastSession;
  const recitationScore = lastSession?.score ?? 0;
  const starCount = Math.max(1, Math.min(5, Math.round(recitationScore / 20)));

  const handleOneClickSwitch = async () => {
    setIsSwitching(true);
    setSwitchError(null);
    try {
      await parentService.generateSwitchToken(child.id);
      window.location.href = '/dashboard/student-portal';
    } catch (err: any) {
      setSwitchError(err?.message || 'تعذر التبديل لحساب الطالب');
      setIsSwitching(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs hover:border-stone-300 transition-all overflow-hidden flex flex-col justify-between group [direction:rtl]">
      {/* 1. Header Bar: Identity, Halaqah, Teacher & Quick Contact */}
      <div className="p-5 sm:p-6 bg-stone-50/60 border-b border-stone-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Avatar & Core Identity */}
          <div className="flex items-center gap-3.5">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-bold shrink-0 shadow-xs border ${
                isFemale
                  ? 'bg-purple-50 text-purple-700 border-purple-200/70'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200/70'
              }`}
            >
              {isFemale ? '👧' : '👦'}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-lg sm:text-xl font-black text-stone-900 tracking-tight">
                  {studentName}
                </h3>

                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                    isFemale
                      ? 'bg-purple-50 text-purple-700 border-purple-200/70'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200/70'
                  }`}
                >
                  {isFemale ? 'طالبة في الحلقات' : 'طالب في الحلقات'}
                </span>

                {child.openAlertsCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                    <AlertTriangle className="w-3 h-3 text-amber-600" />
                    <span>تنبيه متابعة</span>
                  </span>
                )}
              </div>

              {/* Halaqah & Teacher info */}
              <div className="flex items-center gap-3 text-xs text-stone-600 flex-wrap pt-0.5">
                <span className="flex items-center gap-1 font-normal">
                  <Compass className="w-3.5 h-3.5 text-[#1C4B33]" />
                  <span>الحلقة:</span>
                  <strong className="text-stone-900 font-semibold">{halaqahName}</strong>
                </span>

                <span className="text-stone-300">•</span>

                <span className="flex items-center gap-1 font-normal">
                  <GraduationCap className="w-3.5 h-3.5 text-[#C28E5C]" />
                  <span>المحفّظ:</span>
                  <strong className="text-stone-900 font-semibold">{teacherName}</strong>
                </span>

                {teacherPhone && (
                  <a
                    href={`tel:${teacherPhone}`}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 hover:text-stone-900 bg-white hover:bg-stone-50 px-2 py-0.5 rounded-md border border-stone-200 transition-colors"
                    title="الاتصال بالشيخ المحفّظ"
                  >
                    <Phone className="w-3 h-3 text-[#1C4B33]" />
                    <span dir="ltr">{teacherPhone}</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Right side: Level Badge */}
          <div className="self-start sm:self-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-stone-700 border border-stone-200/70 text-xs font-semibold shadow-2xs">
              <Award className="w-4 h-4 text-[#C28E5C]" />
              <span>المستوى: {formatStudentQuranLevel(child.currentLevel)}</span>
            </span>
          </div>
        </div>

        {switchError && (
          <div className="mt-3 p-3 rounded-xl bg-rose-50 text-rose-800 text-xs font-semibold border border-rose-200/80 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>{switchError}</span>
          </div>
        )}
      </div>

      {/* 2. Structured Content Grid (No In-Page Tabs! Everything is Visible at a Glance) */}
      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Column 1: Last Recitation & Teacher Guidance */}
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/70 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#C28E5C]" />
                <span>آخر جلسة تسميع وتقييم الشيخ</span>
              </span>
              {lastSession && (
                <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60">
                  الدرجة: {recitationScore}%
                </span>
              )}
            </div>

            {lastSession ? (
              <div className="space-y-3">
                <div className="flex items-start justify-between flex-wrap gap-2">
                  <div>
                    <div className="text-base font-bold text-stone-900">
                      سورة {lastSession.surah}
                    </div>
                    <div className="text-xs text-stone-500 mt-0.5">
                      الآيات من {lastSession.fromAyah} إلى {lastSession.toAyah}
                    </div>
                  </div>

                  {/* Star Rating */}
                  <div className="flex items-center gap-1 bg-white px-2.5 py-1 rounded-xl border border-stone-200/60 shadow-2xs">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < starCount
                            ? 'text-amber-500 fill-amber-400'
                            : 'text-stone-200 fill-stone-100'
                        }`}
                      />
                    ))}
                    <span className="text-xs font-bold text-stone-700 mr-1.5">
                      {recitationScore >= 90 ? 'ممتاز' : recitationScore >= 80 ? 'جيد جداً' : 'مقبول'}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-stone-500 border-t border-stone-200/60 pt-2 flex items-center justify-between">
                  <span>تاريخ جلسة التسميع:</span>
                  <span className="text-stone-800 font-semibold">
                    {lastSession?.sessionDate ? new Date(lastSession.sessionDate).toLocaleDateString('ar-EG') : '—'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-xs text-stone-400 py-6 text-center">
                بانتظار تسجيل أول جلسة تسميع في سجل الطالب
              </div>
            )}
          </div>

          {/* Teacher Guidance / Advice */}
          {child.activeWeeklyPlan?.aiRecommendation?.parentAdvice ? (
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#C28E5C]/35 flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-white border border-[#C28E5C]/30 flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4 text-[#1C4B33]" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-bold text-stone-900">
                  توجيه الشيخ والمشرف للأسرة:
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">
                  {child.activeWeeklyPlan.aiRecommendation.parentAdvice}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/70 flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-[#C28E5C] shrink-0" />
              <p className="text-xs text-stone-600">
                المعلم راضٍ عن مسيرة الحفظ ولم تسجل ملاحظات خاصة لهذا الأسبوع.
              </p>
            </div>
          )}
        </div>

        {/* Column 2: Memorization Progress & Attendance */}
        <div className="space-y-4">
          {/* 30 Juz Milestone Bar */}
          <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/70 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#1C4B33]" />
                <span className="text-xs font-bold text-stone-800">
                  مسيرة حفظ القرآن الكريم (الأجزاء المحفوظة)
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-stone-500 font-normal">تم إتقان:</span>
                <span className="font-mono font-bold text-stone-900 text-sm">
                  {formatMemorizedCount(memorizedJuz, child.currentLevel)}
                </span>
                <span className="text-xs font-medium text-[#875A34] bg-stone-100 px-2 py-0.5 rounded-full border border-stone-200/60">
                  {memorizedPercentage}%
                </span>
              </div>
            </div>

            <div className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1C4B33] rounded-full transition-all duration-700 ease-out"
                style={{ width: `${Math.max(3, memorizedPercentage)}%` }}
              />
            </div>

            {child.currentProgress && (
              <div className="flex items-center justify-between text-xs text-stone-600 pt-1">
                <span className="text-stone-400">موضع الحفظ الحالي:</span>
                <span className="font-semibold text-stone-800 bg-white px-2.5 py-0.5 rounded-lg border border-stone-200">
                  سورة {child.currentProgress.surah} • آية {child.currentProgress.ayah} ({getJuzDisplayName(child.currentProgress.juz)})
                </span>
              </div>
            )}
          </div>

          {/* Active Weekly Plan & Attendance in a Split Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Active Weekly Plan */}
            <div className="p-3.5 rounded-2xl bg-stone-50/70 border border-stone-200/70 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-stone-800 flex items-center gap-1">
                  <GraduationCap className="w-3.5 h-3.5 text-[#1C4B33]" />
                  <span>الخطة الأسبوعية</span>
                </span>
                {child.activeWeeklyPlan && (
                  <span className="text-[10px] font-mono font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200/60">
                    {child.activeWeeklyPlan.overallCompletionRate}%
                  </span>
                )}
              </div>

              {child.activeWeeklyPlan ? (
                <div className="text-xs font-bold text-stone-900 truncate">
                  {child.activeWeeklyPlan.title}
                </div>
              ) : (
                <div className="text-[11px] text-stone-400 py-1">
                  بانتظار اعتماد الخطة
                </div>
              )}
            </div>

            {/* Attendance Rate */}
            <div className="p-3.5 rounded-2xl bg-stone-50/70 border border-stone-200/70 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-stone-800 flex items-center gap-1">
                  <CalendarCheck className="w-3.5 h-3.5 text-[#1C4B33]" />
                  <span>الحضور والمواظبة</span>
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.2 rounded border ${attendanceStatus.color}`}>
                  {attendanceStatus.text}
                </span>
              </div>

              <div className="text-xs font-mono font-bold text-stone-900">
                {attendanceRate}% مواظبة
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Parent Action Hub Bar */}
      <div className="px-5 sm:px-6 py-4 bg-stone-50/80 border-t border-stone-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Secondary Parent Actions: PIN & Excuse */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Quick PIN Modal Button */}
          <button
            type="button"
            onClick={() => setIsPinModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-stone-700 bg-white border border-stone-200/80 hover:bg-stone-50 rounded-xl transition-all cursor-pointer shadow-xs active:scale-95"
            title="معرفة أو تعديل رمز الدخول السريع للطالب"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#C28E5C]" />
            <span>رمز PIN:</span>
            <span className="font-mono font-bold text-[#1C4B33] bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200/60">
              {child.user?.studentPin || 'غير محدد'}
            </span>
          </button>

          {/* Absence Excuse Modal Button */}
          <button
            type="button"
            onClick={() => setIsExcuseModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-stone-700 bg-white border border-stone-200/80 hover:bg-stone-50 rounded-xl transition-all cursor-pointer shadow-xs active:scale-95"
          >
            <CalendarX className="w-3.5 h-3.5 text-stone-400" />
            <span>تقديم عذر غياب</span>
          </button>
        </div>

        {/* Primary Action: One-Click Switch to Child's Student Portal */}
        <button
          type="button"
          onClick={handleOneClickSwitch}
          disabled={isSwitching}
          className="inline-flex items-center justify-center gap-2 px-4.5 py-2 text-xs sm:text-sm font-bold text-white bg-[#1C4B33] hover:bg-[#153a27] active:scale-[0.98] rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-60"
        >
          {isSwitching ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-white" />
              <span>جاري الانتقال لروضة القرآن...</span>
            </>
          ) : (
            <>
              <UserCheck className="w-4 h-4 text-[#C28E5C]" />
              <span>فتح «روضة القرآن» الخاصة بـ {studentName.split(' ')[0]}</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-80" />
            </>
          )}
        </button>
      </div>

      {/* Modals */}
      <QuickPinModal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        studentId={child.id}
        childName={studentName}
        onSuccess={onRefresh}
      />

      <AbsenceExcuseModal
        isOpen={isExcuseModalOpen}
        onClose={() => setIsExcuseModalOpen(false)}
        studentId={child.id}
        childName={studentName}
        onSuccess={onRefresh}
      />
    </div>
  );
};
