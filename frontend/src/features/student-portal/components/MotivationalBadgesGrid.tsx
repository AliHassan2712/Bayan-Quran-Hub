'use client';

import React from 'react';
import { Award, Lock, Sparkles } from 'lucide-react';
import { StudentBadge } from '../types/student-portal.types';

interface MotivationalBadgesGridProps {
  badges: StudentBadge[];
}

export const MotivationalBadgesGrid: React.FC<MotivationalBadgesGridProps> = ({
  badges,
}) => {
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-8 shadow-xs hover:shadow-md transition-all duration-200 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-bayan-olive/8 text-bayan-olive flex items-center justify-center font-bold">
              <Award className="w-4 h-4 text-bayan-gold-600" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              أوسمة وشارات الشرف القرآنية 🎖️
            </h2>
          </div>
          <p className="text-xs text-slate-500 mr-10">
            أوسمة فخرية تفتح تلقائياً كلما زاد التزامك بالحفظ والمواظبة على الحلقات.
          </p>
        </div>

        <div className="text-xs font-semibold px-3.5 py-1.5 rounded-xl bg-slate-50 text-slate-800 border border-slate-200/70 shadow-2xs self-start sm:self-auto flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-bayan-gold-600" />
          <span>تم تحقيق <strong className="text-bayan-olive font-mono text-sm">{unlockedCount}</strong> من أصل {badges.length} أوسمة</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
        {badges.map((badge) => {
          return (
            <div
              key={badge.id}
              className={`relative rounded-xl p-4 flex flex-col items-center text-center transition-all duration-200 border group ${
                badge.unlocked
                  ? 'bg-white border-amber-200/80 shadow-xs hover:-translate-y-0.5 hover:shadow-sm'
                  : 'bg-slate-50/60 border-slate-200/60 opacity-60 hover:opacity-80'
              }`}
            >
              {/* Badge Icon Container */}
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl mb-2.5 transition-transform group-hover:scale-105 shadow-2xs ${
                  badge.unlocked
                    ? 'bg-amber-50/80 border border-amber-200/70 text-amber-900'
                    : 'bg-slate-200/70 grayscale border border-slate-300'
                }`}
              >
                {badge.icon}
              </div>

              {/* Title */}
              <h4 className="text-xs font-bold text-slate-900 line-clamp-1 mb-1">
                {badge.title}
              </h4>

              {/* Description */}
              <p className="text-[11px] text-slate-500 font-normal leading-snug line-clamp-2">
                {badge.description}
              </p>

              {/* Status Indicator */}
              <div className="mt-2.5">
                {badge.unlocked ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                    <Sparkles className="w-2.5 h-2.5 text-bayan-gold-600" />
                    <span>مُحقّق ✓</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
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
