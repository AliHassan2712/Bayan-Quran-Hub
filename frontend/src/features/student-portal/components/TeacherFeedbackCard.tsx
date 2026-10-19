'use client';

import React from 'react';
import { Star, MessageSquareHeart, GraduationCap, Clock, MapPin } from 'lucide-react';
import { StudentStats } from '../types/student-portal.types';

interface TeacherFeedbackCardProps {
  stats: StudentStats;
  halaqah?: {
    name?: string;
    level?: string;
    schedule?: any;
    room?: any;
    teacher?: {
      name?: string;
      phone?: string;
    };
  };
}

export const TeacherFeedbackCard: React.FC<TeacherFeedbackCardProps> = ({
  stats,
  halaqah,
}) => {
  const lastSession = stats.lastSession;
  const score = lastSession?.score || 0;
  const starCount = Math.max(1, Math.min(5, Math.round(score / 20)));

  // Safely format schedule whether it is a string or an object with { days, startTime, endTime, room }
  const formatSchedule = (sch: any): string | null => {
    if (!sch) return null;
    if (typeof sch === 'string') return sch;
    if (typeof sch === 'object') {
      const daysStr = Array.isArray(sch.days)
        ? sch.days.join('، ')
        : typeof sch.days === 'string'
        ? sch.days
        : '';
      const timeStr =
        sch.startTime && sch.endTime
          ? `من ${sch.startTime} إلى ${sch.endTime}`
          : sch.startTime || '';
      const parts = [daysStr, timeStr].filter(Boolean);
      return parts.length > 0 ? parts.join(' • ') : null;
    }
    return null;
  };

  const scheduleText = formatSchedule(halaqah?.schedule);
  const roomText =
    typeof halaqah?.room === 'string'
      ? halaqah.room
      : typeof halaqah?.schedule?.room === 'string'
      ? halaqah.schedule.room
      : null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* 1. Last Recitation Evaluation */}
      <div className="bg-white rounded-3xl border border-stone-200/90 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <MessageSquareHeart className="w-5 h-5 text-[#1C4B33]" />
              <h3 className="text-sm sm:text-base font-black text-[#1C4B33]">
                آخر تقييم من الشيخ المحفّظ
              </h3>
            </div>
            {lastSession && (
              <span className="text-xs font-mono font-bold px-3 py-1 rounded-xl bg-[#FAF5EB] text-[#8A633B] border border-[#C28E5C]/35">
                {score}%
              </span>
            )}
          </div>

          {lastSession ? (
            <div>
              {/* Stars */}
              <div className="flex items-center gap-1 mb-2.5">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star
                    key={i}
                    className={`w-5 h-5 ${
                      i < starCount
                        ? 'text-[#C28E5C] fill-[#C28E5C]'
                        : 'text-stone-200'
                    }`}
                  />
                ))}
                <span className="text-xs font-bold text-stone-700 mr-2">
                  {score >= 90
                    ? 'ممتاز جداً 🌟'
                    : score >= 80
                    ? 'جيد جداً 👍'
                    : score >= 70
                    ? 'جيد'
                    : 'يحتاج لمزيد من المراجعة'}
                </span>
              </div>

              <div className="text-sm font-black text-stone-800 mb-1">
                تسميع {lastSession.surah} (الآيات {lastSession.fromAyah} -{' '}
                {lastSession.toAyah})
              </div>

              {lastSession.notes && (
                <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border-r-4 border-r-[#C28E5C] border border-[#EADBCA] text-xs text-stone-900 font-medium leading-relaxed mt-3">
                  <span className="font-bold text-[#8A633B]">توجيه الشيخ: </span>
                  {lastSession.notes}
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-stone-600 font-semibold py-6 text-center">
              لا توجد جلسات تسميع موثقة حتى الآن
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-stone-200 flex items-center justify-between text-xs text-stone-700 font-medium">
          <span>متوسط درجاتك الأخير: <strong className="text-stone-900 font-mono font-black">{stats.recentAvgScore}%</strong></span>
          <span>إجمالي التسميعات: <strong className="text-stone-900 font-mono font-black">{stats.totalRecitations}</strong></span>
        </div>
      </div>

      {/* 2. Halaqah Info Card */}
      <div className="bg-white rounded-3xl border border-stone-200/90 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <GraduationCap className="w-5 h-5 text-[#C28E5C]" />
            <h3 className="text-sm sm:text-base font-black text-[#1C4B33]">
              بيانات حلقتك القرآنية
            </h3>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2] border border-stone-200/90">
              <span className="text-stone-700 font-bold">اسم الحلقة:</span>
              <strong className="text-stone-900 font-black">
                {halaqah?.name || 'حلقة البيان'}
              </strong>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2] border border-stone-200/90">
              <span className="text-stone-700 font-bold">الشيخ المحفّظ:</span>
              <div className="flex items-center gap-2">
                <strong className="text-stone-900 font-black">
                  {halaqah?.teacher?.name || 'شيخ الحلقة'}
                </strong>
                {halaqah?.teacher?.phone && (
                  <span className="text-xs text-[#1C4B33] font-mono font-bold">
                    ({halaqah.teacher.phone})
                  </span>
                )}
              </div>
            </div>

            {scheduleText && (
              <div className="flex items-center gap-2 text-stone-800 font-semibold px-1 pt-1">
                <Clock className="w-3.5 h-3.5 text-[#C28E5C] shrink-0" />
                <span>الموعد: {scheduleText}</span>
              </div>
            )}

            {roomText && (
              <div className="flex items-center gap-2 text-stone-800 font-semibold px-1">
                <MapPin className="w-3.5 h-3.5 text-[#C28E5C] shrink-0" />
                <span>القاعة: {roomText}</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-stone-200 flex items-center justify-between text-xs text-stone-700 font-medium">
          <span>سلسلة الالتزام الحالية:</span>
          <span className="font-bold text-[#8A633B] font-mono">🔥 {stats.streakDays} أيام متواصلة</span>
        </div>
      </div>
    </div>
  );
};
