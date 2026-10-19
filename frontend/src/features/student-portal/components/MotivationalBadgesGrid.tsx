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
    <div className="bg-white rounded-3xl border border-stone-200/90 p-5 sm:p-7 shadow-xs">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#C28E5C]" />
          <h2 className="text-base sm:text-lg font-black text-[#1C4B33]">
            أوسمة وشارات الشرف القرآنية
          </h2>
        </div>
        <div className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#FAF5EB] text-[#8A633B] border border-[#C28E5C]/35">
          تم تحقيق {unlockedCount} من {badges.length} أوسمة
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {badges.map((badge) => {
          return (
            <div
              key={badge.id}
              className={`relative rounded-2xl p-3.5 flex flex-col items-center text-center transition-all ${
                badge.unlocked
                  ? 'bg-linear-to-b from-[#FFFDF9] to-[#FAF4E8] border border-[#C28E5C]/45 shadow-xs hover:-translate-y-0.5'
                  : 'bg-[#FAF7F2]/80 border border-stone-200/70 opacity-60'
              }`}
            >
              {/* Badge Icon */}
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl mb-2.5 shadow-2xs ${
                  badge.unlocked
                    ? 'bg-white border border-[#C28E5C]/35 ring-2 ring-[#C28E5C]/20'
                    : 'bg-stone-200/60 grayscale'
                }`}
              >
                {badge.icon}
              </div>

              {/* Title */}
              <h4 className="text-xs font-black text-stone-900 line-clamp-1 mb-1">
                {badge.title}
              </h4>

              {/* Description */}
              <p className="text-[11px] text-stone-700 font-medium leading-tight line-clamp-2">
                {badge.description}
              </p>

              {/* Status Indicator */}
              <div className="mt-2.5">
                {badge.unlocked ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8A633B] bg-[#C28E5C]/20 px-2.5 py-0.5 rounded-full">
                    <Sparkles className="w-2.5 h-2.5" />
                    مُنجز
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-600 bg-stone-200/80 px-2.5 py-0.5 rounded-full">
                    <Lock className="w-2.5 h-2.5" />
                    قيد التحدي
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
