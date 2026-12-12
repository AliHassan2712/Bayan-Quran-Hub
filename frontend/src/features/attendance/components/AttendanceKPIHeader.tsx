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
  selectedDate: string; // صيغة التاريخ YYYY-MM-DD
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
  // دوال مساعدة للتنقل بين التواريخ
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
      ? 'text-emerald-800 bg-emerald-50 border-emerald-200/70'
      : rate >= 75
      ? 'text-[#875A34] bg-stone-100 border-stone-200/70'
      : 'text-rose-800 bg-rose-50 border-rose-200/70';

  return (
    <div className="space-y-5">
      {/* 1. شريط التحكم: محدد الحلقة، عناصر التحكم بالتاريخ، الإجراءات الأساسية */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          {/* القائمة المنسدلة للحلقة أو شارة المعلم المقفلة */}
          <div className="flex-1 min-w-[280px]">
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              {isTeacher ? 'حلقتي القرآنية' : 'الحلقة القرآنية المستهدفة'}
            </label>
            {isTeacher ? (
              <div className="h-11 px-4 rounded-xl bg-stone-50 border border-stone-200 text-stone-900 text-sm font-bold flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#1C4B33] shrink-0" />
                  <span>
                    {halaqat.find((h) => h.id === selectedHalaqahId)?.name ||
                      teacherHalaqahName ||
                      'حلقتي القرآنية'}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-stone-600 bg-white px-2.5 py-0.5 rounded-lg border border-stone-200">
                  حلقتك المعتمدة
                </span>
              </div>
            ) : (
              <div className="relative">
                <select
                  value={selectedHalaqahId}
                  onChange={(e) => onSelectHalaqah(e.target.value)}
                  className="w-full h-11 px-4 pr-10 rounded-xl bg-stone-50/60 border border-stone-200 text-stone-900 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4B33]/20 focus:border-[#1C4B33] transition-all cursor-pointer"
                >
                  <option value="" disabled>
                    اختر حلقة قرآنية
                  </option>
                  {halaqat.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.level})
                    </option>
                  ))}
                </select>
                <BookOpen className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            )}
          </div>

          {/* منتقي التاريخ وأداة التنقل */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                تاريخ الجلسة القرآنية
              </label>
              <div className="flex items-center gap-1.5">
                {/* اليوم السابق (يتجه السهم لليمين في واجهة RTL) */}
                <button
                  type="button"
                  onClick={() => handleDateShift(-1)}
                  title="اليوم السابق"
                  className="h-11 w-11 rounded-xl bg-stone-100 hover:bg-stone-200 active:scale-95 text-stone-700 flex items-center justify-center transition-all cursor-pointer shrink-0 border border-stone-200"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                <div className="relative">
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => onSelectDate(e.target.value)}
                    className="h-11 px-3.5 rounded-xl bg-stone-50/60 border border-stone-200 text-stone-900 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4B33]/20 focus:border-[#1C4B33] transition-all cursor-pointer"
                  />
                </div>

                {/* اليوم التالي (يتجه السهم لليسار في واجهة RTL) */}
                <button
                  type="button"
                  onClick={() => handleDateShift(1)}
                  title="اليوم التالي"
                  className="h-11 w-11 rounded-xl bg-stone-100 hover:bg-stone-200 active:scale-95 text-stone-700 flex items-center justify-center transition-all cursor-pointer shrink-0 border border-stone-200"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                {!isToday() && (
                  <button
                    type="button"
                    onClick={handleSetToday}
                    className="h-11 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 active:scale-95 text-stone-800 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap border border-stone-200"
                  >
                    اليوم
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* الإجراءات: تحضير الجميع كحاضرين + حفظ */}
          {canManage && (
            <div className="flex items-end gap-2 pt-1 lg:pt-0">
              <button
                type="button"
                onClick={onMarkAllPresent}
                disabled={!selectedHalaqahId || isSaving}
                className="h-11 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200/80 font-semibold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs active:scale-95 whitespace-nowrap"
              >
                <CheckCheck className="w-4 h-4 text-[#1C4B33]" />
                <span>تحضير الكل كحاضرين</span>
              </button>

              <button
                type="button"
                onClick={onSave}
                disabled={!selectedHalaqahId || isSaving}
                className="h-11 px-5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs active:scale-[0.98] whitespace-nowrap bg-[#1C4B33] hover:bg-[#153a27] text-white"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'جاري الاعتماد...' : 'حفظ واعتماد الكشف'}</span>
                {hasUnsavedChanges && (
                  <span className="w-2 h-2 rounded-full bg-[#C28E5C]" />
                )}
              </button>
            </div>
          )}
        </div>

        {/* العنوان الفرعي المقروء للتاريخ */}
        <div className="text-xs text-stone-500 font-normal flex items-center gap-2 pt-1 border-t border-stone-100">
          <Calendar className="w-3.5 h-3.5 text-[#C28E5C]" />
          <span>سجل دوام: {formattedDate}</span>
          {hasUnsavedChanges && (
            <span className="text-[#875A34] font-medium bg-stone-100 px-2 py-0.5 rounded-full border border-stone-200/60">
              يوجد تعديلات غير محفوظة
            </span>
          )}
        </div>
      </div>

      {/* 2. شبكة مقاييس مؤشرات الأداء */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {/* إجمالي الطلاب */}
          <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-stone-500 mb-2">
              <span className="text-xs font-semibold">إجمالي الحلقة</span>
              <div className="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center text-stone-700">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-bold font-mono text-stone-900">
              {summary.totalStudents}
            </div>
            <span className="text-[11px] text-stone-400 font-normal mt-1">طالب مسجل</span>
          </div>

          {/* حاضر */}
          <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-emerald-800 mb-2">
              <span className="text-xs font-semibold">الحاضرون</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-800">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-bold font-mono text-emerald-800">
              {summary.presentCount}
            </div>
            <span className="text-[11px] text-stone-400 font-normal mt-1">
              {summary.totalStudents > 0
                ? Math.round((summary.presentCount / summary.totalStudents) * 100)
                : 0}
              % من الإجمالي
            </span>
          </div>

          {/* غائب */}
          <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-rose-800 mb-2">
              <span className="text-xs font-semibold">الغائبون</span>
              <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center text-rose-800">
                <XCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-bold font-mono text-rose-800">
              {summary.absentCount}
            </div>
            <span className="text-[11px] text-stone-400 font-normal mt-1">غياب غير مبرر</span>
          </div>

          {/* متأخر */}
          <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-amber-800 mb-2">
              <span className="text-xs font-semibold">المتأخرون</span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-800">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-bold font-mono text-amber-800">
              {summary.lateCount}
            </div>
            <span className="text-[11px] text-stone-400 font-normal mt-1">تأخر عن الموعد</span>
          </div>

          {/* بعذر */}
          <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-stone-700 mb-2">
              <span className="text-xs font-semibold">المعذورون</span>
              <div className="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center text-stone-700">
                <HelpCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-bold font-mono text-stone-800">
              {summary.excusedCount}
            </div>
            <span className="text-[11px] text-stone-400 font-normal mt-1">غياب مبرر بعذر</span>
          </div>

          {/* نسبة الحضور */}
          <div className={`rounded-2xl p-4 border shadow-xs flex flex-col justify-between ${rateColor}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold">نسبة الحضور</span>
              <Sparkles className="w-4 h-4 text-[#C28E5C]" />
            </div>
            <div className="text-2xl font-bold font-mono">{rate}%</div>
            <div className="w-full bg-stone-200/60 rounded-full h-1.5 mt-2 overflow-hidden">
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
