'use client';

import React from 'react';
import {
  CalendarDays,
  Clock,
  MapPin,
  UserCheck,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { StudentJourneyData } from '../types/student-portal.types';

interface HalaqahScheduleCardProps {
  currentHalaqah?: StudentJourneyData['student']['currentHalaqah'];
}

const ALL_DAYS: Array<{ key: string; nameAr: string; dayIndex: number }> = [
  { key: 'SATURDAY', nameAr: 'السبت', dayIndex: 6 },
  { key: 'SUNDAY', nameAr: 'الأحد', dayIndex: 0 },
  { key: 'MONDAY', nameAr: 'الاثنين', dayIndex: 1 },
  { key: 'TUESDAY', nameAr: 'الثلاثاء', dayIndex: 2 },
  { key: 'WEDNESDAY', nameAr: 'الأربعاء', dayIndex: 3 },
  { key: 'THURSDAY', nameAr: 'الخميس', dayIndex: 4 },
  { key: 'FRIDAY', nameAr: 'الجمعة', dayIndex: 5 },
];

/**
 * Format 24-hour time to friendly Arabic time string (e.g. 16:00 -> 04:00 عصراً)
 */
const formatArabicTime = (timeStr?: string): string => {
  if (!timeStr) return '';
  const parts = timeStr.split(':');
  if (parts.length < 2) return timeStr;

  const hours = parseInt(parts[0], 10);
  const minutes = parts[1];
  if (isNaN(hours)) return timeStr;

  const period =
    hours >= 12
      ? hours >= 17
        ? 'مساءً'
        : hours >= 15
        ? 'عصراً'
        : 'ظهراً'
      : hours >= 5
      ? 'صباحاً'
      : 'فجراً';

  const displayHours = hours % 12 || 12;
  const paddedHours = displayHours < 10 ? `0${displayHours}` : `${displayHours}`;
  return `${paddedHours}:${minutes} ${period}`;
};

export const HalaqahScheduleCard: React.FC<HalaqahScheduleCardProps> = ({
  currentHalaqah,
}) => {
  if (!currentHalaqah) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs [direction:rtl]">
        <div className="flex items-center gap-3 text-stone-500">
          <div className="w-10 h-10 rounded-xl bg-stone-100 flex items-center justify-center text-stone-400">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-stone-800">
              جدول الحصص الأسبوعية
            </h3>
            <p className="text-xs text-stone-500">
              لم يتم تعيينك في حلقة قرآنية محددة بعد، يرجى مراجعة إدارة المركز.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // توحيد صيغة كائن الجدول الزمني
  const rawSchedule = currentHalaqah.schedule;
  const scheduleObj =
    typeof rawSchedule === 'object' && rawSchedule !== null
      ? rawSchedule
      : {
          days: ['SUNDAY', 'TUESDAY', 'THURSDAY'],
          startTime: '16:00',
          endTime: '18:00',
          room: currentHalaqah.room || 'المسجد الرئيسي',
        };

  const activeDays: string[] = Array.isArray(scheduleObj.days) ? scheduleObj.days : [];
  const startTime = scheduleObj.startTime || '16:00';
  const endTime = scheduleObj.endTime || '18:00';
  const roomName = scheduleObj.room || currentHalaqah.room || 'المسجد الرئيسي / مصلى الحلقات';
  const teacherName = currentHalaqah.teacher?.name || 'الشيخ المحفّظ';

  const todayIndex = new Date().getDay();
  const todayEntry = ALL_DAYS.find((d) => d.dayIndex === todayIndex);
  const isTodaySession = todayEntry ? activeDays.includes(todayEntry.key) : false;

  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs [direction:rtl] space-y-5">
      {/* الترويسة */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1C4B33]/10 text-[#1C4B33] flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5 text-[#1C4B33]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-stone-900 tracking-tight">
                جدول ومواعيد حلقتي القرآنية
              </h3>
              {isTodaySession && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 animate-pulse">
                  <Sparkles className="w-3 h-3 text-emerald-600" />
                  لديك حلقة اليوم!
                </span>
              )}
            </div>
            <p className="text-xs text-stone-500 font-medium">
              أيام وساعات انعقاد حلقة «{currentHalaqah.name}» المعتمدة أسبوعياً
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-stone-100 text-stone-700 text-xs font-bold self-start sm:self-auto">
          <BookOpen className="w-3.5 h-3.5 text-[#1C4B33]" />
          <span>حلقة {currentHalaqah.name}</span>
        </div>
      </div>

      {/* شريط الأيام */}
      <div className="space-y-2">
        <span className="text-xs font-bold text-stone-600 block">
          أيام الانعقاد الأسبوعية:
        </span>
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {ALL_DAYS.map((day) => {
            const isAssigned = activeDays.includes(day.key);
            const isToday = day.dayIndex === todayIndex;

            return (
              <div
                key={day.key}
                className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-xl border text-center transition-all ${
                  isAssigned
                    ? isToday
                      ? 'bg-[#1C4B33] text-white border-[#1C4B33] shadow-xs scale-102 ring-2 ring-[#C28E5C]/40'
                      : 'bg-emerald-50/70 border-emerald-200/90 text-emerald-950 font-bold'
                    : 'bg-stone-50/60 border-stone-100 text-stone-400 font-normal'
                }`}
              >
                <span className="text-[11px] sm:text-xs font-bold leading-tight">
                  {day.nameAr}
                </span>
                <span className="text-[9px] mt-1">
                  {isAssigned ? (
                    isToday ? (
                      <span className="font-bold text-[#C28E5C]">اليوم 🟢</span>
                    ) : (
                      <span className="text-emerald-700 font-semibold">حلقة</span>
                    )
                  ) : (
                    <span className="text-stone-300">—</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* الشارات الوصفية (الوقت، القاعة، المعلم) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        <div className="bg-stone-50 border border-stone-200/70 rounded-xl p-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center shrink-0 border border-amber-200/60">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-stone-500 font-medium block">
              ساعات الحلقة
            </span>
            <span className="text-xs font-bold text-stone-800 block truncate" dir="rtl">
              {formatArabicTime(startTime)} — {formatArabicTime(endTime)}
            </span>
          </div>
        </div>

        <div className="bg-stone-50 border border-stone-200/70 rounded-xl p-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 border border-emerald-200/60">
            <MapPin className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-stone-500 font-medium block">
              مكان ومقر الانعقاد
            </span>
            <span className="text-xs font-bold text-stone-800 block truncate">
              {roomName}
            </span>
          </div>
        </div>

        <div className="bg-stone-50 border border-stone-200/70 rounded-xl p-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center shrink-0 border border-blue-200/60">
            <UserCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-stone-500 font-medium block">
              الشيخ المحفّظ
            </span>
            <span className="text-xs font-bold text-stone-800 block truncate">
              الشيخ {teacherName}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
