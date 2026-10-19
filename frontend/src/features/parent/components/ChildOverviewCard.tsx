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
} from 'lucide-react';
import { EnrichedChild } from '../types/parent.types';
import { QuickPinModal } from './QuickPinModal';
import { AbsenceExcuseModal } from './AbsenceExcuseModal';
import { parentService } from '../services/parent.service';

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
  const halaqahName = child.currentHalaqah?.name || 'غير محدد';
  const teacherName = child.currentHalaqah?.teacher?.name || 'محفّظ الحلقة';
  const teacherPhone = child.currentHalaqah?.teacher?.phone;
  const memorizedPercentage = Math.round(((child.memorizedJuzCount || 0) / 30) * 100);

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
    <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col justify-between">
      {/* Top Header */}
      <div className="p-5 sm:p-6 border-b border-stone-100 bg-linear-to-b from-[#FAF7F2] to-white">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-13 h-13 rounded-2xl bg-[#1C4B33]/10 border border-[#1C4B33]/25 flex items-center justify-center text-xl font-black text-[#1C4B33] shrink-0">
              {child.gender === 'FEMALE' ? '👧' : '👦'}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-[#1C4B33]">
                  {studentName}
                </h3>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FAF5EB] text-[#8A633B] border border-[#C28E5C]/35">
                  {child.currentLevel || 'مرحلة التلقين'}
                </span>
                {child.openAlertsCount > 0 && (
                  <span className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300">
                    <AlertTriangle className="w-3 h-3 text-amber-600" />
                    تنبيه متابعة أكاديمي
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-500 mt-1 flex items-center gap-2 flex-wrap">
                <span>الحلقة: <strong className="text-stone-800">{halaqahName}</strong></span>
                <span>•</span>
                <span>الشيخ: <strong className="text-stone-800">{teacherName}</strong></span>
                {teacherPhone && (
                  <span className="text-[11px] text-[#1C4B33] font-mono">({teacherPhone})</span>
                )}
              </p>
            </div>
          </div>
        </div>

        {switchError && (
          <div className="mt-3 p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold border border-rose-200">
            {switchError}
          </div>
        )}
      </div>

      {/* 4-Metric Grid */}
      <div className="p-5 sm:p-6 grid grid-cols-2 lg:grid-cols-4 gap-3 bg-white">
        {/* Metric 1: Memorization */}
        <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#C28E5C]/25">
          <div className="flex items-center justify-between text-[#8A633B] text-xs font-bold mb-1">
            <span className="flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" />
              المحفوظ
            </span>
            <span className="font-mono">{memorizedPercentage}%</span>
          </div>
          <div className="text-lg font-black text-stone-900">
            {child.memorizedJuzCount || 0}{' '}
            <span className="text-xs font-normal text-stone-500">من 30 جزءاً</span>
          </div>
          <div className="w-full h-1.5 bg-[#EAE4D5] rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-linear-to-l from-[#C28E5C] to-[#1C4B33] rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, memorizedPercentage)}%` }}
            />
          </div>
        </div>

        {/* Metric 2: Attendance */}
        <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-stone-200/80">
          <div className="flex items-center justify-between text-stone-600 text-xs font-bold mb-1">
            <span className="flex items-center gap-1">
              <CalendarCheck className="w-3.5 h-3.5 text-[#1C4B33]" />
              الحضور والالتزام
            </span>
            <span
              className={`font-mono font-bold ${
                child.attendanceMetrics.attendanceRate >= 85
                  ? 'text-[#1C4B33]'
                  : 'text-[#8A633B]'
              }`}
            >
              {child.attendanceMetrics.attendanceRate}%
            </span>
          </div>
          <div className="text-lg font-black text-stone-900">
            {child.attendanceMetrics.attendanceRate >= 90 ? 'ممتاز' : 'جيد'}
            <span className="text-xs font-normal text-stone-500 mr-1.5">
              ({child.attendanceMetrics.recentAbsencesCount} غياب مؤخراً)
            </span>
          </div>
          <div className="text-xs text-stone-700 font-semibold mt-2">
            إجمالي الأيام: {child.attendanceMetrics.totalDays}
          </div>
        </div>

        {/* Metric 3: Recitation */}
        <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-stone-200/90">
          <div className="flex items-center justify-between text-stone-800 text-xs font-bold mb-1">
            <span className="flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-[#C28E5C]" />
              آخر تسميع
            </span>
            {child.recitationMetrics.lastSession && (
              <span className="font-mono font-bold text-[#8A633B]">
                {child.recitationMetrics.lastSession.score}%
              </span>
            )}
          </div>
          {child.recitationMetrics.lastSession ? (
            <>
              <div className="text-sm font-black text-stone-900 truncate">
                {child.recitationMetrics.lastSession.surah}
              </div>
              <div className="text-xs text-stone-700 font-semibold mt-2">
                الآيات {child.recitationMetrics.lastSession.fromAyah} -{' '}
                {child.recitationMetrics.lastSession.toAyah}
              </div>
            </>
          ) : (
            <div className="text-xs text-stone-600 font-semibold mt-2">لا يوجد تسميع مسجل</div>
          )}
        </div>

        {/* Metric 4: Weekly Plan */}
        <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-stone-200/90">
          <div className="flex items-center justify-between text-stone-800 text-xs font-bold mb-1">
            <span className="flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5 text-[#1C4B33]" />
              خطة الأسبوع
            </span>
            {child.activeWeeklyPlan && (
              <span className="font-mono font-bold text-[#1C4B33]">
                {child.activeWeeklyPlan.overallCompletionRate}%
              </span>
            )}
          </div>
          {child.activeWeeklyPlan ? (
            <>
              <div className="text-sm font-black text-stone-900 truncate">
                {child.activeWeeklyPlan.title}
              </div>
              <div className="w-full h-1.5 bg-[#EAE4D5] rounded-full mt-2 overflow-hidden">
                <div
                  className="h-full bg-[#1C4B33] rounded-full transition-all duration-500"
                  style={{
                    width: `${child.activeWeeklyPlan.overallCompletionRate}%`,
                  }}
                />
              </div>
            </>
          ) : (
            <div className="text-xs text-stone-600 font-semibold mt-2">بانتظار اعتماد الخطة</div>
          )}
        </div>
      </div>

      {/* AI Advice for Parent */}
      {child.activeWeeklyPlan?.aiRecommendation?.parentAdvice && (
        <div className="px-5 sm:px-6 pb-4">
          <div className="p-4 rounded-2xl bg-linear-to-r from-[#FAF5EB] via-[#FDFBF7] to-[#FAF5EB] border border-[#C28E5C]/35 flex items-start gap-3">
            <div className="w-7 h-7 rounded-xl bg-[#C28E5C]/20 flex items-center justify-center shrink-0 text-[#8A633B]">
              <Sparkles className="w-4 h-4 text-[#C28E5C]" />
            </div>
            <div>
              <div className="text-xs font-black text-[#8A633B] mb-0.5">
                توجيه الذكاء الاصطناعي الأكاديمي للأسرة:
              </div>
              <p className="text-xs text-stone-900 font-medium leading-relaxed">
                {child.activeWeeklyPlan.aiRecommendation.parentAdvice}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Card Footer Actions */}
      <div className="px-5 sm:px-6 py-4 bg-[#FAF7F2]/80 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          {/* Quick PIN Button */}
          <button
            type="button"
            onClick={() => setIsPinModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-stone-700 bg-white border border-stone-200/90 hover:bg-[#FAF5EB] hover:border-[#C28E5C]/40 rounded-xl transition-all cursor-pointer shadow-2xs"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#C28E5C]" />
            <span>رمز الدخول (PIN)</span>
            {child.user?.studentPin && (
              <span className="font-mono font-black text-[#1C4B33] bg-[#FAF5EB] px-1.5 py-0.5 rounded-md border border-[#C28E5C]/35 text-[11px]">
                {child.user.studentPin}
              </span>
            )}
          </button>

          {/* Absence Excuse Button */}
          <button
            type="button"
            onClick={() => setIsExcuseModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-stone-700 bg-white border border-stone-200/90 hover:bg-[#FAF5EB] hover:border-[#C28E5C]/40 rounded-xl transition-all cursor-pointer shadow-2xs"
          >
            <CalendarX className="w-3.5 h-3.5 text-stone-500" />
            <span>عذر غياب</span>
          </button>
        </div>

        {/* One-Click Child Switch Action */}
        <button
          type="button"
          onClick={handleOneClickSwitch}
          disabled={isSwitching}
          className="flex items-center gap-2 px-4 py-2 text-xs font-black text-white bg-[#1C4B33] hover:bg-[#153826] active:scale-98 rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-60"
        >
          {isSwitching ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C28E5C]" />
              <span>جاري الدخول لحساب الطالب...</span>
            </>
          ) : (
            <>
              <UserCheck className="w-4 h-4 text-[#F5DEB3]" />
              <span>واجهة الطالب (One-Click)</span>
              <ExternalLink className="w-3 h-3 opacity-70" />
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
