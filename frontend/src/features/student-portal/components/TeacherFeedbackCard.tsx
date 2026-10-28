'use client';

import React from 'react';
import { Star, GraduationCap, Clock, MapPin } from 'lucide-react';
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
      : 'القاعة الرئيسية';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {/* 1. Last Recitation Evaluation Showcase */}
      <div className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold border border-amber-200/60">
                <Star className="w-4 h-4 text-bayan-gold-600 fill-amber-500" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                آخر تقييم وإشادة من الشيخ المحفّظ
              </h3>
            </div>

            {lastSession && (
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                درجة الإتقان: {score}%
              </span>
            )}
          </div>

          {lastSession ? (
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/70 space-y-3">
              {/* Star Rating */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < starCount
                          ? 'text-amber-500 fill-amber-400'
                          : 'text-slate-200 fill-slate-100'
                      }`}
                    />
                  ))}
                </div>

                <span className="text-xs font-semibold text-amber-900 bg-amber-100/80 px-2.5 py-0.5 rounded-md">
                  {score >= 90
                    ? 'ممتاز جداً 🌟'
                    : score >= 80
                    ? 'جيد جداً 👍'
                    : score >= 70
                    ? 'جيد'
                    : 'يحتاج لمزيد من المراجعة'}
                </span>
              </div>

              {/* Recitation Content */}
              <div className="pt-1">
                <div className="text-sm sm:text-base font-bold text-slate-900">
                  سورة {lastSession.surah}
                </div>
                <div className="text-xs text-slate-600 font-medium mt-0.5">
                  الآيات المقروءة: من {lastSession.fromAyah} إلى {lastSession.toAyah}
                </div>
              </div>

              {/* Teacher's Note */}
              {lastSession.notes ? (
                <div className="bg-white p-3 rounded-lg border border-slate-200/80 text-xs text-slate-700 leading-relaxed font-normal">
                  «{lastSession.notes}»
                </div>
              ) : (
                <div className="text-xs text-slate-500 italic">
                  «أحسنت يا بني، قراءة طيبة ومخارج متقنة، واصل هذا التميز!»
                </div>
              )}
            </div>
          ) : (
            <div className="py-10 text-center text-slate-400 text-xs">
              لا توجد جلسات تسميع مسجلة بعد، شارك في الحلقة القادمة لبدء سجلك الذهبي!
            </div>
          )}
        </div>

        {/* Footer date */}
        <div className="text-xs text-slate-400 flex items-center justify-between border-t border-slate-100 pt-3">
          <span>التاريخ:</span>
          <span className="font-medium text-slate-600">
            {lastSession?.sessionDate ? new Date(lastSession.sessionDate).toLocaleDateString('ar-EG') : '—'}
          </span>
        </div>
      </div>

      {/* 2. Halaqah & Teacher Profile Card */}
      <div className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-xl bg-bayan-olive/8 text-bayan-olive flex items-center justify-center font-bold">
              <GraduationCap className="w-4 h-4 text-bayan-olive" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              بيانات حلقتك القرآنية والشيخ المحفّظ
            </h3>
          </div>

          <div className="space-y-2.5">
            {/* Halaqah Name */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-slate-400 block">اسم الحلقة:</span>
                <span className="text-sm font-bold text-slate-900">
                  {halaqah?.name || 'حلقة عامة جامعة'}
                </span>
              </div>
              <span className="text-xs font-semibold text-bayan-olive bg-bayan-olive/8 px-2.5 py-0.5 rounded-md border border-bayan-olive/15">
                حلقة منتظمة
              </span>
            </div>

            {/* Teacher Details */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-slate-400 block">الشيخ المحفّظ:</span>
                <span className="text-sm font-bold text-slate-900">
                  {halaqah?.teacher?.name || 'الشيخ المحفّظ'}
                </span>
              </div>
              {halaqah?.teacher?.phone && (
                <span className="text-xs font-mono font-semibold text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200" dir="ltr">
                  {halaqah.teacher.phone}
                </span>
              )}
            </div>

            {/* Room & Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-bayan-olive shrink-0" />
                <span className="font-semibold text-slate-800 truncate">{roomText}</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="font-semibold text-slate-800 truncate">
                  {scheduleText || 'أيام الحلقة المعتمدة'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Spiritual encouragement */}
        <div className="bg-bayan-olive/5 p-3 rounded-xl border border-bayan-olive/15 text-xs text-bayan-olive-900 font-medium leading-relaxed">
          💡 <strong>نصيحة الشيخ لك:</strong> احرص دائماً على الحضور مبكراً للوضوء والجلوس بأدب وتوقير في حلقة القرآن؛ فإن الملائكة تحف مجالس الذكر وتغشاها السكينة.
        </div>
      </div>
    </div>
  );
};
