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
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col justify-between group">
      {/* 1. Header Bar: Identity, Halaqah, Teacher & Quick Contact */}
      <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-50 via-white to-emerald-50/30 border-b border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Avatar & Core Identity */}
          <div className="flex items-center gap-4">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-black shrink-0 shadow-2xs border ${
                isFemale
                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}
            >
              {isFemale ? '👧' : '👦'}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  {studentName}
                </h3>

                <span
                  className={`text-[11px] font-bold px-3 py-0.5 rounded-full border ${
                    isFemale
                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  {isFemale ? 'طالبة في الحلقات' : 'طالب في الحلقات'}
                </span>

                {child.openAlertsCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300">
                    <AlertTriangle className="w-3 h-3 text-amber-600" />
                    <span>تنبيه متابعة دراسي</span>
                  </span>
                )}
              </div>

              {/* Halaqah & Teacher info */}
              <div className="flex items-center gap-3 text-xs text-slate-600 flex-wrap pt-0.5">
                <span className="flex items-center gap-1 font-medium">
                  <Compass className="w-3.5 h-3.5 text-emerald-700" />
                  <span>الحلقة:</span>
                  <strong className="text-slate-900">{halaqahName}</strong>
                </span>

                <span className="text-slate-300">•</span>

                <span className="flex items-center gap-1 font-medium">
                  <GraduationCap className="w-3.5 h-3.5 text-amber-600" />
                  <span>المحفّظ:</span>
                  <strong className="text-slate-900">{teacherName}</strong>
                </span>

                {teacherPhone && (
                  <a
                    href={`tel:${teacherPhone}`}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-0.5 rounded-lg border border-emerald-200 transition-colors"
                    title="الاتصال بالشيخ المحفّظ"
                  >
                    <Phone className="w-3 h-3" />
                    <span dir="ltr">{teacherPhone}</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Right side: Level Badge */}
          <div className="self-start sm:self-center">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold shadow-2xs">
              <Award className="w-4 h-4 text-amber-600" />
              <span>المستوى: {formatStudentQuranLevel(child.currentLevel)}</span>
            </span>
          </div>
        </div>

        {switchError && (
          <div className="mt-3 p-3 rounded-xl bg-rose-50 text-rose-800 text-xs font-bold border border-rose-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>{switchError}</span>
          </div>
        )}
      </div>

      {/* 2. Primary Progress Tracker (The 30 Juz Milestone Bar) */}
      <div className="p-5 sm:p-6 bg-slate-50/50 border-b border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-700" />
            <span className="text-xs font-black text-slate-800">
              مسيرة حفظ القرآن الكريم (الأجزاء المحفوظة)
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">تم إتقان:</span>
            <span className="font-mono font-black text-emerald-800 text-sm">
              {formatMemorizedCount(memorizedJuz, child.currentLevel)}
            </span>
            <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
              {memorizedPercentage}%
            </span>
          </div>
        </div>

        {/* Visual Progress Bar */}
        <div className="w-full h-3 bg-slate-200/80 rounded-full overflow-hidden p-0.5 border border-slate-200">
          <div
            className="h-full bg-gradient-to-l from-amber-400 via-emerald-600 to-emerald-800 rounded-full transition-all duration-700 ease-out shadow-xs"
            style={{ width: `${Math.max(3, memorizedPercentage)}%` }}
          />
        </div>

        {/* Current position */}
        {child.currentProgress && (
          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600">
            <span className="font-medium text-slate-500">
              موضع التسميع والحفظ الحالي:
            </span>
            <span className="font-bold text-emerald-900 bg-white px-2.5 py-0.5 rounded-lg border border-slate-200 shadow-2xs">
              {child.currentProgress.surah} • آية {child.currentProgress.ayah} ({getJuzDisplayName(child.currentProgress.juz)})
            </span>
          </div>
        )}
      </div>

      {/* 3. Three Rich Metric Cards: Attendance, Last Session, Weekly Plan */}
      <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-4 bg-white">
        {/* Card 1: Attendance & Regularity */}
        <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <CalendarCheck className="w-4 h-4 text-emerald-700" />
              <span>حضور الحلقات</span>
            </span>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${attendanceStatus.color}`}>
              {attendanceStatus.text}
            </span>
          </div>

          <div className="flex items-baseline justify-between pt-1">
            <div className="text-2xl font-black font-sans text-slate-900">
              {attendanceRate}%
            </div>
            <div className="text-xs text-slate-500">
              {child.attendanceMetrics?.recentAbsencesCount || 0} غياب مؤخراً
            </div>
          </div>

          <div className="text-[11px] text-slate-500 border-t border-slate-200/60 pt-2 flex items-center justify-between">
            <span>إجمالي أيام الحضور المسجلة:</span>
            <span className="font-bold text-slate-800 font-mono">
              {child.attendanceMetrics?.totalDays || 0} يوم
            </span>
          </div>
        </div>

        {/* Card 2: Last Recitation Evaluation */}
        <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-600" />
              <span>آخر جلسة تسميع</span>
            </span>
            {lastSession && (
              <span className="text-xs font-mono font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                {recitationScore}%
              </span>
            )}
          </div>

          {lastSession ? (
            <div>
              <div className="text-sm font-black text-slate-900 truncate">
                {lastSession.surah}
              </div>
              <div className="text-xs text-slate-600 font-medium mt-0.5">
                الآيات من {lastSession.fromAyah} إلى {lastSession.toAyah}
              </div>

              {/* Star Rating */}
              <div className="flex items-center gap-1 mt-2">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i < starCount
                        ? 'text-amber-500 fill-amber-400'
                        : 'text-slate-200 fill-slate-100'
                    }`}
                  />
                ))}
                <span className="text-[11px] font-bold text-slate-700 mr-1.5">
                  {recitationScore >= 90 ? 'ممتاز جداً 🌟' : recitationScore >= 80 ? 'جيد جداً' : 'مقبول'}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-400 font-medium py-3 text-center">
              بانتظار تسجيل أول جلسة تسميع
            </div>
          )}

          <div className="text-[11px] text-slate-400 border-t border-slate-200/60 pt-2 flex items-center justify-between">
            <span>تاريخ آخر تسميع:</span>
            <span className="text-slate-600 font-medium">
              {lastSession?.sessionDate ? new Date(lastSession.sessionDate).toLocaleDateString('ar-EG') : '—'}
            </span>
          </div>
        </div>

        {/* Card 3: Weekly Plan Status */}
        <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-emerald-700" />
              <span>الخطة الأسبوعية</span>
            </span>
            {child.activeWeeklyPlan && (
              <span className="text-xs font-mono font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                {child.activeWeeklyPlan.overallCompletionRate}%
              </span>
            )}
          </div>

          {child.activeWeeklyPlan ? (
            <div>
              <div className="text-sm font-black text-slate-900 truncate">
                {child.activeWeeklyPlan.title}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                نسبة إنجاز المهام القرآنية لهذا الأسبوع
              </div>

              <div className="w-full h-2 bg-slate-200 rounded-full mt-2.5 overflow-hidden">
                <div
                  className="h-full bg-emerald-700 rounded-full transition-all duration-500"
                  style={{ width: `${child.activeWeeklyPlan.overallCompletionRate}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-400 font-medium py-3 text-center">
              بانتظار اعتماد الخطة الأسبوعية
            </div>
          )}

          <div className="text-[11px] text-slate-400 border-t border-slate-200/60 pt-2 flex items-center justify-between">
            <span>الحالة:</span>
            <span className="font-bold text-emerald-800">
              {child.activeWeeklyPlan ? 'نشطة ومستمرة' : 'قيد الإعداد'}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Pedagogical Guidance from the Supervisor / Teacher */}
      {child.activeWeeklyPlan?.aiRecommendation?.parentAdvice && (
        <div className="px-5 sm:px-6 pb-4">
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50/70 via-white to-amber-50/60 border border-emerald-200/80 flex items-start gap-3.5 shadow-2xs">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 shadow-2xs">
              <GraduationCap className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="space-y-0.5">
              <div className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                <span>توجيه وإرشاد المشرف التربوي للأسرة هذا الأسبوع:</span>
              </div>
              <p className="text-xs text-slate-700 font-medium leading-relaxed">
                {child.activeWeeklyPlan.aiRecommendation.parentAdvice}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 5. Parent Action Hub Bar */}
      <div className="px-5 sm:px-6 py-4 bg-slate-50/90 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Secondary Parent Actions: PIN & Excuse */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Quick PIN Modal Button */}
          <button
            type="button"
            onClick={() => setIsPinModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:border-amber-400 hover:bg-amber-50/50 rounded-xl transition-all cursor-pointer shadow-2xs"
            title="معرفة أو تعديل رمز الدخول السريع للطالب"
          >
            <KeyRound className="w-3.5 h-3.5 text-amber-600" />
            <span>رمز PIN:</span>
            <span className="font-mono font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              {child.user?.studentPin || 'غير محدد'}
            </span>
          </button>

          {/* Absence Excuse Modal Button */}
          <button
            type="button"
            onClick={() => setIsExcuseModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-100 rounded-xl transition-all cursor-pointer shadow-2xs"
          >
            <CalendarX className="w-3.5 h-3.5 text-slate-500" />
            <span>تقديم عذر غياب مسبق</span>
          </button>
        </div>

        {/* Primary Action: One-Click Switch to Child's Student Portal */}
        <button
          type="button"
          onClick={handleOneClickSwitch}
          disabled={isSwitching}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-black text-white bg-gradient-to-r from-emerald-800 to-emerald-700 hover:from-emerald-900 hover:to-emerald-800 active:scale-98 rounded-xl shadow-sm hover:shadow transition-all cursor-pointer disabled:opacity-60"
        >
          {isSwitching ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
              <span>جاري الانتقال لروضة القرآن...</span>
            </>
          ) : (
            <>
              <UserCheck className="w-4 h-4 text-amber-300" />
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
