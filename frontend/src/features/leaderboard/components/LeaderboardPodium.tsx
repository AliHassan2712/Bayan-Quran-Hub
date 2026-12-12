'use client';

import React from 'react';
import { Crown, Medal, Award, Sparkles, BookOpen, User } from 'lucide-react';
import { LeaderboardPodium as PodiumType, StudentRankItem } from '../types/leaderboard.types';

interface LeaderboardPodiumProps {
  podium: PodiumType;
  gender: 'MALE' | 'FEMALE';
}

export const LeaderboardPodium: React.FC<LeaderboardPodiumProps> = ({
  podium,
  gender,
}) => {
  const { first, second, third } = podium;
  const isFemale = gender === 'FEMALE';

  const renderCard = (
    student: StudentRankItem | null,
    place: 1 | 2 | 3,
    heightClass: string
  ) => {
    if (!student) {
      return (
        <div
          className={`flex-1 bg-white/40 rounded-3xl border border-dashed border-slate-300 flex flex-col items-center justify-center p-4 text-center ${heightClass}`}
        >
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-2 font-bold text-sm">
            {place === 1 ? '🥇' : place === 2 ? '🥈' : '🥉'}
          </div>
          <span className="text-xs text-slate-400 font-bold">بانتظار المتصدر</span>
        </div>
      );
    }

    const placeStyles = {
      1: {
        border: 'border-bayan-gold-400',
        bg: 'bg-gradient-to-b from-amber-50/90 via-white to-amber-50/40',
        badgeBg: 'bg-gradient-to-r from-amber-500 to-amber-600 text-white',
        medalIcon: Crown,
        medalColor: 'text-amber-500',
        shadow: 'shadow-lg shadow-amber-500/15',
        ring: 'ring-4 ring-amber-400/30',
        title: isFemale ? 'المتصدرة الأولى' : 'المتصدر الأول',
      },
      2: {
        border: 'border-slate-300',
        bg: 'bg-gradient-to-b from-slate-50 via-white to-slate-100/50',
        badgeBg: 'bg-slate-700 text-white',
        medalIcon: Medal,
        medalColor: 'text-slate-500',
        shadow: 'shadow-md shadow-slate-300/30',
        ring: 'ring-2 ring-slate-300/50',
        title: isFemale ? 'المركز الثاني' : 'المركز الثاني',
      },
      3: {
        border: 'border-amber-700/40',
        bg: 'bg-gradient-to-b from-amber-100/30 via-white to-amber-100/20',
        badgeBg: 'bg-amber-800 text-white',
        medalIcon: Award,
        medalColor: 'text-amber-700',
        shadow: 'shadow-md shadow-amber-800/10',
        ring: 'ring-2 ring-amber-600/30',
        title: isFemale ? 'المركز الثالث' : 'المركز الثالث',
      },
    }[place];

    const MedalIcon = placeStyles.medalIcon;

    return (
      <div
        className={`flex-1 rounded-3xl border ${placeStyles.border} ${placeStyles.bg} ${placeStyles.shadow} p-5 flex flex-col justify-between items-center text-center relative overflow-hidden transition-transform hover:-translate-y-1 duration-200 ${heightClass}`}
      >
        {/* توهج وبريق للمركز الأول */}
        {place === 1 && (
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-400/15 rounded-full blur-2xl pointer-events-none" />
        )}

        {/* شارة ترتيب المركز */}
        <div className="flex items-center gap-1.5 z-10">
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider ${placeStyles.badgeBg}`}
          >
            {placeStyles.title}
          </span>
        </div>

        {/* الصورة الرمزية والتاج */}
        <div className="relative my-3 z-10">
          <div
            className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-bayan-olive-900 text-bayan-gold-400 font-black text-xl sm:text-2xl flex items-center justify-center shadow-md ${placeStyles.ring}`}
          >
            {student.studentName.charAt(0)}
          </div>

          <div
            className={`absolute -top-3 -right-2 w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center ${placeStyles.medalColor}`}
          >
            <MedalIcon className="w-5 h-5" />
          </div>
        </div>

        {/* الاسم والحلقة */}
        <div className="space-y-1 z-10 w-full px-2">
          <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
            {student.studentName}
          </h3>
          <p className="text-[11px] font-bold text-bayan-olive-800 truncate">
            {student.halaqahName}
          </p>
          <p className="text-[10px] text-slate-400 font-semibold truncate">
            المحفّظ: {student.teacherName}
          </p>
        </div>

        {/* النتيجة وعنوان الشارة */}
        <div className="w-full mt-3 pt-3 border-t border-slate-200/70 space-y-1.5 z-10">
          <div className="inline-block px-2.5 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-700 shadow-2xs">
            {student.badgeTitle}
          </div>

          <div className="flex items-center justify-around text-xs font-bold pt-1">
            <div>
              <span className="text-[10px] text-slate-400 block font-normal">مؤشر الإتقان</span>
              <span className="text-base font-black text-bayan-olive-950">
                {student.compositeScore}%
              </span>
            </div>
            <div className="w-px h-6 bg-slate-200" />
            <div>
              <span className="text-[10px] text-slate-400 block font-normal">المحفوظ</span>
              <span className="text-base font-black text-amber-600">
                {student.memorizedJuzCount}{' '}
                <span className="text-[10px] font-semibold text-slate-400">جزءاً</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col sm:flex-row items-end justify-center gap-4 py-4 max-w-4xl mx-auto">
      {/* المركز الثاني (فضي - على اليمين في RTL أو اليسار على سطح المكتب) */}
      {renderCard(second, 2, 'h-[340px] sm:order-1')}

      {/* المركز الأول (ذهبي - الأطول في المنتصف) */}
      {renderCard(first, 1, 'h-[370px] sm:order-2')}

      {/* المركز الثالث (برونزي) */}
      {renderCard(third, 3, 'h-[320px] sm:order-3')}
    </div>
  );
};
