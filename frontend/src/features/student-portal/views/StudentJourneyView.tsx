'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Compass,
  RotateCw,
  Crown,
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
  const firstName = student.name ? student.name.split(' ')[0] : 'القرآني';
  const inProgressAjza = 30 - journey.memorizedAjza;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 [direction:rtl]">
      {/* Luminous, Warm & Compact Header */}
      <div className="bg-gradient-to-r from-emerald-50/90 via-white to-amber-50/70 rounded-3xl p-5 sm:p-6 border border-emerald-100/90 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Greeting & Identity */}
          <div className="flex items-center gap-4">
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#1C4B33] to-[#286a48] text-[#C28E5C] flex items-center justify-center text-2xl shadow-xs shrink-0 border border-[#143725]">
              🗺️
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100/80 text-emerald-800 border border-emerald-200/60">
                  مسيرة الختمة المباركة
                </span>
                <span className="text-[11px] font-semibold text-stone-500">
                  الأجزاء الـ 30
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
                خَرِيطَةُ أَجْزَاءِ البَطَلِ {firstName}! 🌿
              </h1>

              <p className="text-xs text-stone-600 font-medium leading-relaxed">
                تتبّع مسار حفظك جزءاً فجزءاً حتى تختم كتاب الله كاملاً بإتقان وتجويد
              </p>
            </div>
          </div>

          {/* Indicators & Refresh */}
          <div className="flex items-center gap-3 self-start sm:self-auto shrink-0">
            {/* Memorized Ajza */}
            <div className="bg-white/95 border border-emerald-200/80 shadow-2xs rounded-2xl py-2 px-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="text-right">
                <div className="text-base sm:text-lg font-black font-mono text-emerald-900 leading-tight">
                  {journey.memorizedAjza} <span className="text-xs font-bold text-emerald-700">أجزاء</span>
                </div>
                <div className="text-[10px] text-emerald-700 font-bold">أجزاء متقنة</div>
              </div>
            </div>

            {/* Percentage */}
            <div className="bg-white/95 border border-amber-200/80 shadow-2xs rounded-2xl py-2 px-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-500 border border-amber-200/60 flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5 text-amber-500" />
              </div>
              <div className="text-right">
                <div className="text-base sm:text-lg font-black font-mono text-amber-900 leading-tight">
                  {journey.completionPercentage}%
                </div>
                <div className="text-[10px] text-amber-700 font-bold">إنجاز المصحف</div>
              </div>
            </div>

            {/* Remaining */}
            <div className="hidden sm:flex bg-white/95 border border-blue-200/80 shadow-2xs rounded-2xl py-2 px-3.5 items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/60 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-blue-600" />
              </div>
              <div className="text-right">
                <div className="text-base sm:text-lg font-black font-mono text-blue-900 leading-tight">
                  {inProgressAjza} <span className="text-xs font-bold text-blue-700">أجزاء</span>
                </div>
                <div className="text-[10px] text-blue-700 font-bold">متبقية للختمة</div>
              </div>
            </div>

            {/* Silent Refresh Button */}
            <button
              type="button"
              onClick={() => loadJourney(true)}
              disabled={refreshing}
              className="p-2.5 rounded-xl bg-white border border-stone-200 text-stone-400 hover:text-stone-700 hover:bg-stone-50 transition-all shadow-2xs cursor-pointer active:scale-95 disabled:opacity-50"
              title="تحديث الخريطة"
            >
              <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-700' : ''}`} />
            </button>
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
