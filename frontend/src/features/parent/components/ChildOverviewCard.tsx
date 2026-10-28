'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  Award,
  Sparkles,
  KeyRound,
  CalendarX,
  ExternalLink,
  AlertTriangle,
  UserCheck,
  GraduationCap,
  Loader2,
  Phone,
  CheckCircle2,
  Star,
  Compass,
  ArrowUpRight,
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
  const [activeTab, setActiveTab] = useState<'plan' | 'recitation' | 'guidance'>('plan');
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
    <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs hover:border-stone-300 transition-all overflow-hidden flex flex-col justify-between group">
      {/* 1. Header Bar: Identity, Halaqah, Teacher & Quick Contact */}
      <div className="p-5 sm:p-6 bg-stone-50/50 border-b border-stone-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Avatar & Core Identity */}
          <div className="flex items-center gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-bold shrink-0 shadow-xs border ${
                isFemale
                  ? 'bg-purple-50 text-purple-700 border-purple-200/70'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200/70'
              }`}
            >
              {isFemale ? '👧' : '👦'}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-stone-900 tracking-tight">
                  {studentName}
                </h3>

                <span
                  className={`text-[10px] font-medium px-2.5 py-0.5 rounded-full border ${
                    isFemale
                      ? 'bg-purple-50 text-purple-700 border-purple-200/70'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200/70'
                  }`}
                >
                  {isFemale ? 'طالبة في الحلقات' : 'طالب في الحلقات'}
                </span>

                {child.openAlertsCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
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
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-stone-100 text-stone-700 border border-stone-200/70 text-xs font-medium">
              <Award className="w-3.5 h-3.5 text-[#C28E5C]" />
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

      {/* 2. Sub-tabs Navigation */}
      <div className="px-5 pt-3 border-b border-stone-100 bg-white flex items-center gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('plan')}
          className={`py-2 px-3.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 ${
            activeTab === 'plan'
              ? 'bg-[#1C4B33] text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/80'
          }`}
        >
          <BookOpen className={`w-3.5 h-3.5 ${activeTab === 'plan' ? 'text-[#C28E5C]' : 'text-stone-400'}`} />
          <span>الخطة ومسيرة الحفظ</span>
          <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-stone-100 text-stone-700 font-mono">
            {memorizedPercentage}%
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('recitation')}
          className={`py-2 px-3.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 ${
            activeTab === 'recitation'
              ? 'bg-[#1C4B33] text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/80'
          }`}
        >
          <Award className={`w-3.5 h-3.5 ${activeTab === 'recitation' ? 'text-[#C28E5C]' : 'text-stone-400'}`} />
          <span>آخر جلسة تسميع</span>
          {lastSession && (
            <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-emerald-100 text-emerald-800 font-bold">
              {recitationScore}%
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('guidance')}
          className={`py-2 px-3.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 ${
            activeTab === 'guidance'
              ? 'bg-[#1C4B33] text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100/80'
          }`}
        >
          <CalendarCheck className={`w-3.5 h-3.5 ${activeTab === 'guidance' ? 'text-[#C28E5C]' : 'text-stone-400'}`} />
          <span>توجيهات الشيخ والحضور</span>
          <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-stone-100 text-stone-700 font-mono">
            {attendanceRate}%
          </span>
        </button>
      </div>

      {/* 3. Tab Panels */}
      {/* Tab 1: Plan & Quran Progress */}
      {activeTab === 'plan' && (
        <div className="p-5 sm:p-6 space-y-4 bg-white animate-in fade-in duration-200">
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

            <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1C4B33] rounded-full transition-all duration-700 ease-out"
                style={{ width: `${Math.max(3, memorizedPercentage)}%` }}
              />
            </div>

            {child.currentProgress && (
              <div className="flex items-center justify-between text-xs text-stone-600 pt-1">
                <span className="text-stone-400">موضع التسميع والحفظ الحالي:</span>
                <span className="font-semibold text-stone-800 bg-white px-2.5 py-0.5 rounded-lg border border-stone-200">
                  {child.currentProgress.surah} • آية {child.currentProgress.ayah} ({getJuzDisplayName(child.currentProgress.juz)})
                </span>
              </div>
            )}
          </div>

          {/* Active Weekly Plan */}
          <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-[#1C4B33]" />
                <span>الخطة الأسبوعية المعتمدة</span>
              </span>
              {child.activeWeeklyPlan && (
                <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                  إنجاز {child.activeWeeklyPlan.overallCompletionRate}%
                </span>
              )}
            </div>

            {child.activeWeeklyPlan ? (
              <div className="space-y-2">
                <div className="text-sm font-bold text-stone-900">
                  {child.activeWeeklyPlan.title}
                </div>
                <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1C4B33] rounded-full transition-all duration-500"
                    style={{ width: `${child.activeWeeklyPlan.overallCompletionRate}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="text-xs text-stone-400 py-2 text-center">
                بانتظار اعتماد الخطة الأسبوعية من شيخ الحلقة
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Last Recitation Evaluation */}
      {activeTab === 'recitation' && (
        <div className="p-5 sm:p-6 bg-white animate-in fade-in duration-200">
          <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/70 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#C28E5C]" />
                <span>تفاصيل آخر جلسة تسميع وتقييم الشيخ</span>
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
                      {lastSession.surah}
                    </div>
                    <div className="text-xs text-stone-500 mt-0.5">
                      الآيات من {lastSession.fromAyah} إلى {lastSession.toAyah}
                    </div>
                  </div>

                  {/* Star Rating */}
                  <div className="flex items-center gap-1 bg-white px-2.5 py-1 rounded-xl border border-stone-200/60">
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
        </div>
      )}

      {/* Tab 3: Guidance & Attendance */}
      {activeTab === 'guidance' && (
        <div className="p-5 sm:p-6 space-y-4 bg-white animate-in fade-in duration-200">
          {/* Attendance metrics */}
          <div className="p-4 rounded-2xl bg-stone-50/70 border border-stone-200/70 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                <CalendarCheck className="w-4 h-4 text-[#1C4B33]" />
                <span>سجل الحضور والمواظبة على الحلقة</span>
              </span>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${attendanceStatus.color}`}>
                {attendanceStatus.text}
              </span>
            </div>

            <div className="flex items-baseline justify-between">
              <div className="text-2xl font-bold font-mono text-stone-900">
                {attendanceRate}%
              </div>
              <div className="text-xs text-stone-500">
                {child.attendanceMetrics?.recentAbsencesCount || 0} غياب مؤخراً • إجمالي {child.attendanceMetrics?.totalDays || 0} يوم حضور
              </div>
            </div>
          </div>

          {/* Supervisor / Teacher Advice */}
          {child.activeWeeklyPlan?.aiRecommendation?.parentAdvice && (
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#C28E5C]/35 flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-white border border-[#C28E5C]/30 flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4 text-[#1C4B33]" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-bold text-stone-900">
                  توجيه الشيخ والمشرف التربوي للأسرة هذا الأسبوع:
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">
                  {child.activeWeeklyPlan.aiRecommendation.parentAdvice}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Parent Action Hub Bar */}
      <div className="px-5 sm:px-6 py-3.5 bg-stone-50/70 border-t border-stone-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Secondary Parent Actions: PIN & Excuse */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Quick PIN Modal Button */}
          <button
            type="button"
            onClick={() => setIsPinModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold text-stone-700 bg-white border border-stone-200/80 hover:bg-stone-50 rounded-xl transition-all cursor-pointer shadow-xs active:scale-95"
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
            className="inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold text-stone-700 bg-white border border-stone-200/80 hover:bg-stone-50 rounded-xl transition-all cursor-pointer shadow-xs active:scale-95"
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
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-[#1C4B33] hover:bg-[#153a27] active:scale-[0.98] rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-60"
        >
          {isSwitching ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-white" />
              <span>جاري الانتقال لروضة القرآن...</span>
            </>
          ) : (
            <>
              <UserCheck className="w-4 h-4 text-[#C28E5C]" />
              <span>الدخول لـ «روضة القرآن» الخاصة بـ {studentName.split(' ')[0]}</span>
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
