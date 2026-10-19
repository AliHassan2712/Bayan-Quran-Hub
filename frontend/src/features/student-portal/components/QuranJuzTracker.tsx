'use client';

import React from 'react';
import { Check, Lock, Sparkles, Trophy } from 'lucide-react';
import { JuzMilestone } from '../types/student-portal.types';

interface QuranJuzTrackerProps {
  juzMap: JuzMilestone[];
  memorizedCount: number;
  completionPercentage: number;
}

export const QuranJuzTracker: React.FC<QuranJuzTrackerProps> = ({
  juzMap,
  memorizedCount,
  completionPercentage,
}) => {
  return (
    <div className="bg-white rounded-3xl border border-stone-200/90 p-5 sm:p-7 shadow-xs">
      {/* Tracker Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🗺️</span>
            <h2 className="text-base sm:text-lg font-black text-[#1C4B33]">
              خريطة رحلة الختمة المباركة (30 جزءاً)
            </h2>
          </div>
          <p className="text-xs text-stone-700 font-medium mt-1">
            تابع مسيرتك في مدارج الحفظ واقترابك من المحطات الذهبية وختم كتاب الله
          </p>
        </div>

        {/* Percentage Badge */}
        <div className="flex items-center gap-3 self-start sm:self-auto bg-[#FAF5EB] border border-[#C28E5C]/35 px-4 py-2.5 rounded-2xl shadow-2xs">
          <div className="text-right">
            <div className="text-xs font-bold text-[#8A633B]">
              إنجازك الإجمالي
            </div>
            <div className="text-lg font-black font-mono text-[#1C4B33]">
              {completionPercentage}%
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#C28E5C]/25 text-[#8A633B] flex items-center justify-center font-black text-sm">
            {memorizedCount}/30
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-[#F3EFE6] h-3.5 rounded-full overflow-hidden p-0.5 border border-[#E5DEC9] mb-6">
        <div
          className="h-full bg-linear-to-l from-[#C28E5C] via-[#2A6644] to-[#1C4B33] rounded-full transition-all duration-700 ease-out"
          style={{ width: `${Math.max(3, completionPercentage)}%` }}
        />
      </div>

      {/* 30-Juz Milestones Grid */}
      <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2 sm:gap-2.5">
        {juzMap.map((juz) => {
          const isCompleted = juz.status === 'COMPLETED';
          const isInProgress = juz.status === 'IN_PROGRESS';

          return (
            <div
              key={juz.juzNumber}
              className={`relative group rounded-2xl p-2 sm:p-2.5 flex flex-col items-center justify-center text-center transition-all duration-200 border ${
                isCompleted
                  ? 'bg-[#EBF5EE] border-[#1C4B33]/30 text-[#1C4B33] shadow-2xs hover:border-[#1C4B33]'
                  : isInProgress
                  ? 'bg-[#FFF9EE] border-[#C28E5C] ring-2 ring-[#C28E5C]/40 text-[#8A633B] shadow-sm font-black'
                  : 'bg-[#FAF7F2] border-stone-300 text-stone-700'
              }`}
            >
              {/* Golden Checkpoint Accent */}
              {juz.isGolden && (
                <div
                  className="absolute -top-2 -right-1 text-xs"
                  title={juz.checkpointTitle || 'محطة ذهبية'}
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C28E5C] fill-[#C28E5C]" />
                </div>
              )}

              {/* Status Icon */}
              <div className="w-6 h-6 rounded-full flex items-center justify-center mb-1 text-xs">
                {isCompleted ? (
                  <Check className="w-4 h-4 text-[#1C4B33] stroke-3" />
                ) : isInProgress ? (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C28E5C] animate-ping" />
                ) : (
                  <Lock className="w-3 h-3 text-stone-400" />
                )}
              </div>

              {/* Juz Number */}
              <span className="text-xs font-black font-mono leading-none">
                {juz.juzNumber}
              </span>
              <span className="text-[10px] text-stone-700 font-bold mt-0.5 truncate max-w-full">
                جزء
              </span>

              {/* Tooltip on Hover */}
              <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center z-20 pointer-events-none">
                <div className="bg-[#1C4B33] text-white text-[11px] font-bold py-1.5 px-3 rounded-xl whitespace-nowrap shadow-xl border border-[#C28E5C]/30 text-right">
                  <div>{juz.name}</div>
                  {juz.checkpointTitle && (
                    <div className="text-amber-300 font-semibold text-[10px]">
                      ⭐ {juz.checkpointTitle}
                    </div>
                  )}
                  <div className="text-emerald-100 text-[10px] font-normal">
                    {isCompleted
                      ? 'تم الإتقان والحفظ بفضل الله'
                      : isInProgress
                      ? 'الجزء الحالي قيد الحفظ'
                      : 'بانتظار البدء'}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend Footer */}
      <div className="mt-6 pt-4 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-700">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#1C4B33]" />
            <span className="text-stone-900 font-bold">أجزاء متقنة ({memorizedCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#C28E5C]" />
            <span className="text-[#8A633B] font-bold">الجزء الحالي قيد الحفظ</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-stone-400" />
            <span className="text-stone-800 font-bold">أجزاء قادمة ({30 - memorizedCount})</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[#8A633B] font-bold text-[11px] bg-[#FAF5EB] px-3 py-1 rounded-xl border border-[#C28E5C]/25">
          <Trophy className="w-3.5 h-3.5 text-[#C28E5C]" />
          <span>محطات التكريم: الربع (8) • النصف (15) • الثلاثة أرباع (23) • الختمة (30)</span>
        </div>
      </div>
    </div>
  );
};
