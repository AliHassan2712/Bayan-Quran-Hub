'use client';

import React from 'react';
import { Check, Lock, Sparkles, Trophy, Award, Crown, Compass } from 'lucide-react';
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
  const remainingCount = Math.max(0, 30 - memorizedCount);

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm hover:shadow-md transition-all space-y-6">
      {/* Tracker Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-black">
              <Compass className="w-5 h-5 text-amber-700" />
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              خَرِيطَةُ رِحْلَةِ الخَتْمَةِ المُبَارَكَةِ (30 جُزْءاً) 🌿
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            «اقْرَأْ وَارْتَقِ وَرَتِّلْ»، تابع محطات صعودك في مدارج الحفظ واقترابك من تتويج والديك بتاج الوقار.
          </p>
        </div>

        {/* Global Progress Summary Card */}
        <div className="flex items-center gap-4 bg-gradient-to-r from-emerald-50 via-white to-amber-50/50 border border-emerald-200/80 px-4 py-2.5 rounded-2xl shadow-2xs self-start sm:self-auto">
          <div className="text-right">
            <div className="text-[11px] font-bold text-slate-500">إجمالي الحفظ المتقن</div>
            <div className="text-xl font-black font-mono text-emerald-800">
              {memorizedCount} <span className="text-xs font-bold text-slate-500">/ 30 جزءاً</span>
            </div>
          </div>

          <div className="h-8 w-px bg-slate-200" />

          <div className="text-right">
            <div className="text-[11px] font-bold text-slate-500">الباقي للختمة</div>
            <div className="text-xl font-black font-mono text-amber-700">
              {remainingCount} <span className="text-xs font-bold text-slate-500">أجزاء</span>
            </div>
          </div>

          <div className="w-11 h-11 rounded-xl bg-emerald-800 text-white flex items-center justify-center font-mono font-black text-sm shadow-xs">
            {completionPercentage}%
          </div>
        </div>
      </div>

      {/* Grand Progress Meter Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-slate-600">
          <span>بداية مسيرة الحفظ</span>
          <span className="text-emerald-800 font-black font-mono">{completionPercentage}% مُنجز بحمد الله</span>
          <span className="flex items-center gap-1 text-amber-700 font-black">
            <Crown className="w-3.5 h-3.5" />
            <span>تاج الختمة المباركة (30 جزءاً)</span>
          </span>
        </div>

        <div className="w-full bg-slate-100 h-4 rounded-full overflow-hidden p-0.5 border border-slate-200 shadow-inner">
          <div
            className="h-full bg-gradient-to-l from-amber-400 via-emerald-600 to-emerald-800 rounded-full transition-all duration-700 ease-out shadow-xs"
            style={{ width: `${Math.max(3, completionPercentage)}%` }}
          />
        </div>
      </div>

      {/* 30-Juz Interactive Milestones Grid */}
      <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2.5 sm:gap-3">
        {juzMap.map((juz) => {
          const isCompleted = juz.status === 'COMPLETED';
          const isInProgress = juz.status === 'IN_PROGRESS';
          const isGolden = juz.isGolden || [5, 10, 15, 20, 25, 30].includes(juz.juzNumber);

          return (
            <div
              key={juz.juzNumber}
              className={`relative rounded-2xl p-2.5 flex flex-col items-center justify-between text-center transition-all duration-200 border cursor-default group ${
                isCompleted
                  ? 'bg-gradient-to-b from-emerald-50 to-emerald-100/60 border-emerald-300 text-emerald-950 shadow-2xs hover:border-emerald-500 hover:shadow-xs'
                  : isInProgress
                  ? 'bg-gradient-to-b from-amber-50 to-amber-100/70 border-amber-400 ring-2 ring-amber-300/60 text-amber-950 shadow-xs font-black animate-pulse'
                  : 'bg-slate-50/80 border-slate-200/90 text-slate-500 hover:border-slate-300'
              }`}
            >
              {/* Golden Milestone Crown Icon */}
              {isGolden && (
                <div
                  className="absolute -top-2.5 -right-1 text-xs"
                  title={juz.checkpointTitle || `محطة ذهبية (الجزء ${juz.juzNumber})`}
                >
                  <div className="w-5 h-5 rounded-full bg-amber-400 text-amber-950 border border-white flex items-center justify-center shadow-xs">
                    <Crown className="w-3 h-3 fill-amber-950" />
                  </div>
                </div>
              )}

              {/* Status Icon */}
              <div className="w-7 h-7 rounded-xl flex items-center justify-center mb-1 text-xs transition-transform group-hover:scale-110">
                {isCompleted ? (
                  <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                    <Check className="w-3.5 h-3.5 stroke-3" />
                  </div>
                ) : isInProgress ? (
                  <div className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-xs">
                    <Sparkles className="w-3.5 h-3.5 fill-white" />
                  </div>
                ) : (
                  <div className="w-6 h-6 rounded-full bg-slate-200/70 text-slate-400 flex items-center justify-center">
                    <Lock className="w-3 h-3 text-slate-400" />
                  </div>
                )}
              </div>

              {/* Juz Number */}
              <span className="text-xs sm:text-sm font-black font-mono leading-none">
                {juz.juzNumber}
              </span>

              {/* Juz Name preview */}
              <span className="text-[10px] font-bold mt-1 text-slate-600 truncate max-w-full">
                {juz.name || `جزء ${juz.juzNumber}`}
              </span>

              {/* Status pill */}
              <span
                className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md mt-1 leading-none ${
                  isCompleted
                    ? 'bg-emerald-200/80 text-emerald-900'
                    : isInProgress
                    ? 'bg-amber-200 text-amber-950'
                    : 'bg-slate-200/60 text-slate-500'
                }`}
              >
                {isCompleted ? 'مُتقَن' : isInProgress ? 'حالي' : 'متبقٍ'}
              </span>
            </div>
          );
        })}
      </div>

      {/* Legend footer */}
      <div className="flex items-center justify-center gap-4 sm:gap-6 flex-wrap text-xs text-slate-500 pt-2 border-t border-slate-100">
        <div className="flex items-center gap-1.5">
          <div className="w-3.5 h-3.5 rounded-md bg-emerald-600" />
          <span className="font-bold text-slate-700">أجزاء تم إتقانها</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3.5 h-3.5 rounded-md bg-amber-400 ring-2 ring-amber-200" />
          <span className="font-bold text-slate-700">الجزء قيد التسميع الآن</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3.5 h-3.5 rounded-md bg-slate-200" />
          <span className="font-bold text-slate-700">المحطات القادمة</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Crown className="w-4 h-4 text-amber-500 fill-amber-400" />
          <span className="font-bold text-slate-700">المحطات الذهبية الكبرى</span>
        </div>
      </div>
    </div>
  );
};
