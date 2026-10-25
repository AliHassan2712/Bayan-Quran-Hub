'use client';

import React from 'react';
import { Award, Lock, Sparkles, CheckCircle2 } from 'lucide-react';
import { StudentBadge } from '../types/student-portal.types';

interface MotivationalBadgesGridProps {
  badges: StudentBadge[];
}

export const MotivationalBadgesGrid: React.FC<MotivationalBadgesGridProps> = ({
  badges,
}) => {
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm hover:shadow-md transition-all space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-black">
              <Award className="w-5 h-5 text-amber-600" />
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              أَوْسِمَةُ وَشَارَاتُ الشَّرَفِ القُرْآنِيَّةِ 🎖️
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            أوسمة فخرية تفتح تلقائياً كلما زاد التزامك بالحفظ والمواظبة على الحلقات
          </p>
        </div>

        <div className="text-xs font-black px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-50 to-emerald-50 text-slate-800 border border-amber-200/80 shadow-2xs self-start sm:self-auto flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-600" />
          <span>تم تحقيق <strong className="text-emerald-800 font-mono text-sm">{unlockedCount}</strong> من أصل {badges.length} أوسمة</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
        {badges.map((badge) => {
          return (
            <div
              key={badge.id}
              className={`relative rounded-2xl p-4 flex flex-col items-center text-center transition-all duration-200 border group ${
                badge.unlocked
                  ? 'bg-gradient-to-b from-amber-50/50 via-white to-emerald-50/40 border-amber-300 shadow-2xs hover:-translate-y-1 hover:shadow-sm'
                  : 'bg-slate-50/70 border-slate-200/70 opacity-60 hover:opacity-80'
              }`}
            >
              {/* Badge Icon Container */}
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl mb-3 transition-transform group-hover:scale-110 shadow-xs ${
                  badge.unlocked
                    ? 'bg-white border-2 border-amber-300 ring-4 ring-amber-100/60'
                    : 'bg-slate-200/80 grayscale border border-slate-300'
                }`}
              >
                {badge.icon}
              </div>

              {/* Title */}
              <h4 className="text-xs font-black text-slate-900 line-clamp-1 mb-1">
                {badge.title}
              </h4>

              {/* Description */}
              <p className="text-[11px] text-slate-600 font-medium leading-snug line-clamp-2">
                {badge.description}
              </p>

              {/* Status Indicator */}
              <div className="mt-3">
                {badge.unlocked ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-800 bg-emerald-100/90 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    <Sparkles className="w-2.5 h-2.5 text-amber-600" />
                    <span>مُحقّق ✓</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-200/80 px-2.5 py-0.5 rounded-full">
                    <Lock className="w-2.5 h-2.5 text-slate-400" />
                    <span>قيد التحدي</span>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
