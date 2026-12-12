'use client';

import React from 'react';
import { Check, Lock, Sparkles, Crown, Compass } from 'lucide-react';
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
    <div className="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-8 shadow-xs hover:shadow-md transition-all duration-200 space-y-6">
      {/* ترويسة المتتبع */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-bayan-olive/8 text-bayan-olive flex items-center justify-center font-bold">
              <Compass className="w-4 h-4 text-bayan-olive" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              خريطة رحلة الختمة المباركة (30 جزءاً) 🌿
            </h2>
          </div>
          <p className="text-xs text-slate-500 mr-10">
            «اقْرَأْ وَارْتَقِ وَرَتِّلْ»، تابع محطات صعودك في مدارج الحفظ واقترابك من تتويج والديك بتاج الوقار.
          </p>
        </div>

        {/* بطاقة ملخص التقدم العام */}
        <div className="flex items-center gap-4 bg-slate-50 border border-slate-200/70 px-4 py-2.5 rounded-xl shadow-2xs self-start sm:self-auto">
          <div className="text-right">
            <div className="text-xs font-medium text-slate-400">إجمالي الحفظ المتقن</div>
            <div className="text-lg font-bold font-sans text-bayan-olive">
              {memorizedCount} <span className="text-xs font-medium text-slate-500">/ 30 جزءاً</span>
            </div>
          </div>

          <div className="h-7 w-px bg-slate-200" />

          <div className="text-right">
            <div className="text-xs font-medium text-slate-400">الباقي للختمة</div>
            <div className="text-lg font-bold font-sans text-amber-700">
              {remainingCount} <span className="text-xs font-medium text-slate-500">أجزاء</span>
            </div>
          </div>

          <div className="w-10 h-10 rounded-xl bg-bayan-olive text-white flex items-center justify-center font-mono font-bold text-xs shadow-xs">
            {completionPercentage}%
          </div>
        </div>
      </div>

      {/* شريط قياس التقدم الإجمالي */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>بداية مسيرة الحفظ</span>
          <span className="text-bayan-olive font-bold font-mono">{completionPercentage}% مُنجز بحمد الله</span>
          <span className="flex items-center gap-1 text-amber-700 font-bold">
            <Crown className="w-3.5 h-3.5" />
            <span>تاج الختمة (30 جزءاً)</span>
          </span>
        </div>

        <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden p-0.5 border border-slate-200/70">
          <div
            className="h-full bg-gradient-to-l from-bayan-gold via-bayan-olive to-[#143725] rounded-full transition-all duration-700 ease-out"
            style={{ width: `${Math.max(3, completionPercentage)}%` }}
          />
        </div>
      </div>

      {/* شبكة معالم الأجزاء الثلاثين التفاعلية */}
      <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2.5">
        {juzMap.map((juz) => {
          const isCompleted = juz.status === 'COMPLETED';
          const isInProgress = juz.status === 'IN_PROGRESS';
          const isGolden = juz.isGolden || [5, 10, 15, 20, 25, 30].includes(juz.juzNumber);

          return (
            <div
              key={juz.juzNumber}
              className={`relative rounded-xl p-2.5 flex flex-col items-center justify-between text-center transition-all duration-200 border cursor-default group ${
                isCompleted
                  ? 'bg-emerald-50/80 border-emerald-200/80 text-emerald-950 shadow-2xs hover:border-emerald-400'
                  : isInProgress
                  ? 'bg-amber-50/90 border-amber-300 ring-2 ring-amber-200/60 text-amber-950 font-bold'
                  : 'bg-slate-50/70 border-slate-200/60 text-slate-400 hover:border-slate-300'
              }`}
            >
              {/* أيقونة التاج الذهبي للمنجز */}
              {isGolden && (
                <div
                  className="absolute -top-2 -right-1 text-xs"
                  title={juz.checkpointTitle || `محطة ذهبية (الجزء ${juz.juzNumber})`}
                >
                  <div className="w-4 h-4 rounded-full bg-amber-400 text-amber-950 border border-white flex items-center justify-center shadow-2xs">
                    <Crown className="w-2.5 h-2.5 fill-amber-950" />
                  </div>
                </div>
              )}

              {/* أيقونة الحالة */}
              <div className="w-6 h-6 rounded-lg flex items-center justify-center mb-1 text-xs">
                {isCompleted ? (
                  <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                    <Check className="w-3 h-3 stroke-3" />
                  </div>
                ) : isInProgress ? (
                  <div className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-xs animate-pulse">
                    <Sparkles className="w-3 h-3 fill-white" />
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-full bg-slate-200/60 text-slate-400 flex items-center justify-center">
                    <Lock className="w-2.5 h-2.5 text-slate-400" />
                  </div>
                )}
              </div>

              {/* رقم الجزء */}
              <span className="text-xs sm:text-sm font-bold font-mono leading-none">
                {juz.juzNumber}
              </span>

              {/* معاينة اسم الجزء */}
              <span className="text-[10px] font-medium mt-1 text-slate-500 truncate max-w-full">
                {juz.name || `جزء ${juz.juzNumber}`}
              </span>

              {/* شارة الحالة */}
              <span
                className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-md mt-1 leading-none ${
                  isCompleted
                    ? 'bg-emerald-100 text-emerald-800'
                    : isInProgress
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-slate-200/60 text-slate-500'
                }`}
              >
                {isCompleted ? 'مُتقَن' : isInProgress ? 'حالي' : 'متبقٍ'}
              </span>
            </div>
          );
        })}
      </div>

      {/* تذييل الدليل الإيضاحي */}
      <div className="flex items-center justify-center gap-4 sm:gap-6 flex-wrap text-xs text-slate-500 pt-3 border-t border-slate-100">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-md bg-emerald-600" />
          <span className="font-medium text-slate-700">أجزاء تم إتقانها</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-md bg-amber-400 ring-2 ring-amber-200" />
          <span className="font-medium text-slate-700">الجزء قيد التسميع الآن</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-md bg-slate-200" />
          <span className="font-medium text-slate-700">المحطات القادمة</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
          <span className="font-medium text-slate-700">المحطات الذهبية الكبرى</span>
        </div>
      </div>
    </div>
  );
};
