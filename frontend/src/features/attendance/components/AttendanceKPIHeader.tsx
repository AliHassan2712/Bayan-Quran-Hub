'use client';

import React from 'react';
import {
  Calendar,
  ChevronRight,
  ChevronLeft,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  HelpCircle,
  Sparkles,
  CheckCheck,
  Save,
  BookOpen,
} from 'lucide-react';
import { HalaqahAttendanceSummary } from '../types/attendance.types';

export interface HalaqahOption {
  id: string;
  name: string;
  level: string;
}

interface AttendanceKPIHeaderProps {
  selectedHalaqahId: string;
  onSelectHalaqah: (id: string) => void;
  halaqat: HalaqahOption[];
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (date: string) => void;
  summary: HalaqahAttendanceSummary | null;
  onMarkAllPresent: () => void;
  onSave: () => void;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  canManage: boolean;
  isTeacher?: boolean;
  teacherHalaqahName?: string;
}

export const AttendanceKPIHeader: React.FC<AttendanceKPIHeaderProps> = ({
  selectedHalaqahId,
  onSelectHalaqah,
  halaqat,
  selectedDate,
  onSelectDate,
  summary,
  onMarkAllPresent,
  onSave,
  isSaving,
  hasUnsavedChanges,
  canManage,
  isTeacher = false,
  teacherHalaqahName,
}) => {
  // Date navigation helpers
  const handleDateShift = (days: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    const yyyy = current.getFullYear();
    const mm = String(current.getMonth() + 1).padStart(2, '0');
    const dd = String(current.getDate()).padStart(2, '0');
    onSelectDate(`${yyyy}-${mm}-${dd}`);
  };

  const handleSetToday = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    onSelectDate(`${yyyy}-${mm}-${dd}`);
  };

  const isToday = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return selectedDate === `${yyyy}-${mm}-${dd}`;
  };

  const formattedDate = new Date(selectedDate).toLocaleDateString('ar-EG', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const rate = summary?.attendanceRate ?? 100;
  const rateColor =
    rate >= 90
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : rate >= 75
      ? 'text-amber-700 bg-amber-50 border-amber-200'
      : 'text-rose-700 bg-rose-50 border-rose-200';

  return (
    <div className="space-y-5">
      {/* 1. Control Bar: Halaqah selector, Date controls, Primary actions */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          {/* Halaqah Dropdown or Locked Teacher Badge */}
          <div className="flex-1 min-w-[280px]">
            <label className="block text-xs font-black text-slate-700 mb-1.5">
              {isTeacher ? 'حلقتي القرآنية' : 'الحلقة القرآنية المستهدفة'}
            </label>
            {isTeacher ? (
              <div className="h-11 px-4 rounded-xl bg-bayan-olive-50 border border-bayan-olive-200 text-bayan-olive-950 text-sm font-black flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-bayan-olive-800 shrink-0" />
                  <span>
                    {halaqat.find((h) => h.id === selectedHalaqahId)?.name ||
                      teacherHalaqahName ||
                      'حلقتي القرآنية'}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-bayan-olive-800 bg-white px-2.5 py-0.5 rounded-lg border border-bayan-olive-200">
                  حلقتك المعتمدة
                </span>
              </div>
            ) : (
              <div className="relative">
                <select
                  value={selectedHalaqahId}
                  onChange={(e) => onSelectHalaqah(e.target.value)}
                  className="w-full h-11 px-4 pr-10 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33] focus:border-transparent transition-all cursor-pointer"
                >
                  <option value="" disabled>
                    -- اختر حلقة قرآنية --
                  </option>
                  {halaqat.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.level})
                    </option>
                  ))}
                </select>
                <BookOpen className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            )}
          </div>

          {/* Date Picker & Navigator */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <div>
              <label className="block text-xs font-black text-slate-700 mb-1.5">
                تاريخ الجلسة القرآنية
              </label>
              <div className="flex items-center gap-1.5">
                {/* Previous day (arrow points right in RTL) */}
                <button
                  type="button"
                  onClick={() => handleDateShift(-1)}
                  title="اليوم السابق"
                  className="h-11 w-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-all cursor-pointer shrink-0 border border-slate-300"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                <div className="relative">
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => onSelectDate(e.target.value)}
                    className="h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33] transition-all cursor-pointer"
                  />
                </div>

                {/* Next day (arrow points left in RTL) */}
                <button
                  type="button"
                  onClick={() => handleDateShift(1)}
                  title="اليوم التالي"
                  className="h-11 w-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-all cursor-pointer shrink-0 border border-slate-300"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                {!isToday() && (
                  <button
                    type="button"
                    onClick={handleSetToday}
                    className="h-11 px-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-black transition-all cursor-pointer whitespace-nowrap"
                  >
                    اليوم
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Actions: Mark all present + Save */}
          {canManage && (
            <div className="flex items-end gap-2 pt-1 lg:pt-0">
              <button
                type="button"
                onClick={onMarkAllPresent}
                disabled={!selectedHalaqahId || isSaving}
                className="h-11 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-black text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs active:scale-95 whitespace-nowrap"
              >
                <CheckCheck className="w-4 h-4 text-emerald-700" />
                <span>تحضير الكل كحاضرين</span>
              </button>

              <button
                type="button"
                onClick={onSave}
                disabled={!selectedHalaqahId || isSaving}
                className={`h-11 px-5 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md active:scale-95 whitespace-nowrap ${
                  hasUnsavedChanges
                    ? 'bg-[#1C4B33] hover:bg-[#143725] text-white ring-2 ring-[#C28E5C]'
                    : 'bg-[#1C4B33] hover:bg-[#143725] text-white'
                }`}
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'جاري الاعتماد...' : 'حفظ واعتماد الكشف'}</span>
                {hasUnsavedChanges && (
                  <span className="w-2 h-2 rounded-full bg-[#C28E5C] animate-pulse" />
                )}
              </button>
            </div>
          )}
        </div>

        {/* Date human subtitle */}
        <div className="text-xs text-slate-500 font-medium flex items-center gap-2 pt-1 border-t border-slate-100">
          <Calendar className="w-3.5 h-3.5 text-bayan-gold" />
          <span>سجل دوام: {formattedDate}</span>
          {hasUnsavedChanges && (
            <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
              يوجد تعديلات غير محفوظة
            </span>
          )}
        </div>
      </div>

      {/* 2. KPI Metrics Grid */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {/* Total Students */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold">إجمالي الحلقة</span>
              <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900">
              {summary.totalStudents}
            </div>
            <span className="text-[11px] text-slate-400 font-medium mt-1">طالب مسجل</span>
          </div>

          {/* Present */}
          <div className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-emerald-700 mb-2">
              <span className="text-xs font-bold">الحاضرون</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-800">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-emerald-800">
              {summary.presentCount}
            </div>
            <span className="text-[11px] text-emerald-700/80 font-medium mt-1">
              {summary.totalStudents > 0
                ? Math.round((summary.presentCount / summary.totalStudents) * 100)
                : 0}
              % من الإجمالي
            </span>
          </div>

          {/* Absent */}
          <div className="bg-white rounded-2xl p-4 border border-rose-200 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-rose-700 mb-2">
              <span className="text-xs font-bold">الغائبون</span>
              <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center text-rose-800">
                <XCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-rose-800">
              {summary.absentCount}
            </div>
            <span className="text-[11px] text-rose-700/80 font-medium mt-1">غياب غير مبرر</span>
          </div>

          {/* Late */}
          <div className="bg-white rounded-2xl p-4 border border-amber-200 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-amber-700 mb-2">
              <span className="text-xs font-bold">المتأخرون</span>
              <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-800">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-amber-800">
              {summary.lateCount}
            </div>
            <span className="text-[11px] text-amber-700/80 font-medium mt-1">تأخر عن الموعد</span>
          </div>

          {/* Excused */}
          <div className="bg-white rounded-2xl p-4 border border-blue-200 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-blue-700 mb-2">
              <span className="text-xs font-bold">المعذورون</span>
              <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-800">
                <HelpCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-blue-800">
              {summary.excusedCount}
            </div>
            <span className="text-[11px] text-blue-700/80 font-medium mt-1">غياب مبرر بعذر</span>
          </div>

          {/* Attendance Rate */}
          <div className={`rounded-2xl p-4 border shadow-2xs flex flex-col justify-between ${rateColor}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold">نسبة الحضور</span>
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black">{rate}%</div>
            <div className="w-full bg-slate-200/60 rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className="bg-current h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, rate))}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
