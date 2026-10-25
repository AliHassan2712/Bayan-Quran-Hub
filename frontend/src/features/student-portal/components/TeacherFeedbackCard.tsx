'use client';

import React from 'react';
import { Star, MessageSquareHeart, GraduationCap, Clock, MapPin, Award, CheckCircle2, Heart } from 'lucide-react';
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
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-black">
                <Star className="w-5 h-5 text-amber-600 fill-amber-500" />
              </div>
              <h3 className="text-base font-black text-slate-900">
                آخر تقييم وإشادة من الشيخ المحفّظ
              </h3>
            </div>

            {lastSession && (
              <span className="text-xs font-mono font-black px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
                درجة الإتقان: {score}%
              </span>
            )}
          </div>

          {lastSession ? (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50/60 via-white to-emerald-50/40 border border-amber-200/80 space-y-3">
              {/* Star Rating */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      className={`w-5 h-5 ${
                        i < starCount
                          ? 'text-amber-500 fill-amber-400'
                          : 'text-slate-200 fill-slate-100'
                      }`}
                    />
                  ))}
                </div>

                <span className="text-xs font-black text-amber-900 bg-amber-100/80 px-2.5 py-0.5 rounded-lg">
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
                <div className="text-sm sm:text-base font-black text-slate-900">
                  سورة {lastSession.surah}
                </div>
                <div className="text-xs text-slate-600 font-bold mt-0.5">
                  الآيات المقروءة: من {lastSession.fromAyah} إلى {lastSession.toAyah}
                </div>
              </div>

              {/* Teacher's Note */}
              {lastSession.notes ? (
                <div className="bg-white/90 p-3 rounded-xl border border-amber-200 text-xs text-slate-700 leading-relaxed font-medium">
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
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black">
              <GraduationCap className="w-5 h-5 text-emerald-700" />
            </div>
            <h3 className="text-base font-black text-slate-900">
              بيانات حلقتك القرآنية والشيخ المحفّظ
            </h3>
          </div>

          <div className="space-y-3">
            {/* Halaqah Name */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-slate-400 block">اسم الحلقة:</span>
                <span className="text-sm font-black text-slate-900">
                  {halaqah?.name || 'حلقة عامة جامعة'}
                </span>
              </div>
              <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                حلقة شاملة
              </span>
            </div>

            {/* Teacher Details */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-slate-400 block">الشيخ المحفّظ:</span>
                <span className="text-sm font-black text-slate-900">
                  {halaqah?.teacher?.name || 'الشيخ المحفّظ'}
                </span>
              </div>
              {halaqah?.teacher?.phone && (
                <span className="text-xs font-mono font-bold text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200" dir="ltr">
                  {halaqah.teacher.phone}
                </span>
              )}
            </div>

            {/* Room & Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="font-bold text-slate-800 truncate">{roomText}</span>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="font-bold text-slate-800 truncate">
                  {scheduleText || 'أيام الحلقة المعتمدة'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Spiritual encouragement */}
        <div className="bg-emerald-50/70 p-3 rounded-2xl border border-emerald-200/80 text-xs text-emerald-900 font-medium leading-relaxed">
          💡 <strong>نصيحة الشيخ لك:</strong> احرص دائماً على الحضور مبكراً للوضوء والجلوس بأدب وتوقير في حلقة القرآن؛ فإن الملائكة تحف مجالس الذكر وتغشاها السكينة.
        </div>
      </div>
    </div>
  );
};
