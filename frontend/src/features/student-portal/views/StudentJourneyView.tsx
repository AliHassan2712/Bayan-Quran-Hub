'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Compass,
  RotateCw,
  Crown,
  BookOpen,
  Sparkles,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { StudentJourneyData } from '../types/student-portal.types';
import { studentPortalService } from '../services/student-portal.service';
import { QuranJuzTracker } from '../components/QuranJuzTracker';

export const StudentJourneyView: React.FC = () => {
  const [data, setData] = useState<StudentJourneyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadJourney = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const result = await studentPortalService.getJourney();
      setData(result);
    } catch (err: any) {
      setError(err?.message || 'فشل في استرجاع مسيرتك القرآنية');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadJourney();
  }, [loadJourney]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-28 bg-white rounded-2xl border border-slate-200/70 shadow-xs">
        <div className="w-16 h-16 rounded-2xl bg-[#1C4B33]/10 border border-[#1C4B33]/15 flex items-center justify-center mb-4">
          <Loader2 className="w-8 h-8 text-[#1C4B33] animate-spin" />
        </div>
        <p className="text-base font-bold text-slate-800">
          جاري فتح خريطة الأجزاء والختمة المباركة...
        </p>
        <span className="text-xs text-slate-400 mt-1">«بَيَان» رفيقك في إتقان كتاب الله وحفظه</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 sm:p-10 rounded-2xl bg-white border border-slate-200/80 text-center max-w-xl mx-auto shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3 border border-rose-200">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-1">
          تعذر فتح خريطة الأجزاء
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto mb-5 leading-relaxed">
          {error || 'يرجى التأكد من تسجيل دخولك بحساب طالب مفعل'}
        </p>
        <button
          type="button"
          onClick={() => loadJourney()}
          className="px-6 py-2.5 bg-[#1C4B33] hover:bg-[#143725] text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer active:scale-95"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const { student, journey } = data;
  const inProgressAjza = 30 - journey.memorizedAjza;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 [direction:rtl]">
      {/* Header Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-[#1C4B33] text-white p-6 sm:p-8 shadow-xs border border-[#143725]">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-5 border-b border-white/10">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-[#C28E5C] text-xs font-semibold border border-white/10">
              <Compass className="w-3.5 h-3.5 text-[#C28E5C]" />
              <span>مَسِيرَةُ الخَتْمَةِ وَخَرِيطَةُ الأَجْزَاءِ الثلاثين</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
              خَرِيطَةُ أَجْزَاءِ البَطَلِ {student.name?.split(' ')[0] || 'القرآني'} 🗺️
            </h1>

            <p className="text-xs sm:text-sm text-stone-200/90 font-normal leading-relaxed">
              تتبّع مسار حفظك جزءاً فجزءاً حتى تختم كتاب الله كاملاً بإتقان وتجويد.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadJourney(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 active:scale-95 text-white rounded-xl text-xs font-semibold backdrop-blur-md transition-all border border-white/15 cursor-pointer disabled:opacity-50 self-start sm:self-auto shrink-0"
          >
            <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#C28E5C]' : ''}`} />
            <span>{refreshing ? 'جاري التحديث...' : 'تحديث الخريطة'}</span>
          </button>
        </div>

        {/* 3 Progress Indicators */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5">
          {/* 1. Memorized Ajza */}
          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <div className="text-xl font-bold font-mono text-white tracking-tight">
                {journey.memorizedAjza} <span className="text-xs font-normal text-emerald-200">أجزاء</span>
              </div>
              <div className="text-xs text-stone-200 font-medium">أجزاء أتممت حفظها وإتقانها</div>
            </div>
          </div>

          {/* 2. Completion Percentage */}
          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="text-xl font-bold font-mono text-amber-200 tracking-tight">
                {journey.completionPercentage}%
              </div>
              <div className="text-xs text-stone-200 font-medium">نسبة إنجاز المصحف الشريف</div>
            </div>
          </div>

          {/* 3. In progress / remaining */}
          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-400/20 text-blue-300 border border-blue-400/30 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-blue-300" />
            </div>
            <div>
              <div className="text-xl font-bold font-mono text-white tracking-tight">
                {inProgressAjza} <span className="text-xs font-normal text-blue-200">أجزاء</span>
              </div>
              <div className="text-xs text-stone-200 font-medium">متبقية لختام المسيرة</div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 30-Juz Journey Map */}
      <div className="space-y-6">
        <QuranJuzTracker
          juzMap={journey.juzMap}
          memorizedCount={journey.memorizedAjza}
          completionPercentage={journey.completionPercentage}
        />
      </div>
    </div>
  );
};
