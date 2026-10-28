'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Trophy,
  RotateCw,
  Award,
  AlertCircle,
  Loader2,
  Crown,
  Medal,
  ArrowLeft,
} from 'lucide-react';
import { StudentJourneyData } from '../types/student-portal.types';
import { studentPortalService } from '../services/student-portal.service';
import { MotivationalBadgesGrid } from '../components/MotivationalBadgesGrid';
import { APP_ROUTES } from '@/shared';

export const StudentBadgesView: React.FC = () => {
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
      setError(err?.message || 'فشل في استرجاع الأوسمة');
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
          جاري فتح خزانة الأوسمة ولوحة الشرف...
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
          تعذر فتح خزانة الأوسمة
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

  const { student, badges } = data;
  const firstName = student.name ? student.name.split(' ')[0] : 'البطل';
  const unlockedBadges = badges.filter((b) => b.unlocked);

  return (
    <div className="space-y-6 animate-in fade-in duration-300 [direction:rtl]">
      {/* Luminous, Warm & Compact Header */}
      <div className="bg-gradient-to-r from-emerald-50/90 via-white to-amber-50/70 rounded-3xl p-5 sm:p-6 border border-emerald-100/90 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Greeting & Identity */}
          <div className="flex items-center gap-4">
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#1C4B33] to-[#286a48] text-[#C28E5C] flex items-center justify-center text-2xl shadow-xs shrink-0 border border-[#143725]">
              🏆
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100/80 text-emerald-800 border border-emerald-200/60">
                  لوحة الشرف والإنجازات
                </span>
                <span className="text-[11px] font-semibold text-stone-500">
                  الأوسمة القرآنية
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
                أَوْسِمَتُكَ القُرْآنِيَّةُ يَا {firstName}! 🌟
              </h1>

              <p className="text-xs text-stone-600 font-medium leading-relaxed">
                كل وسام تحققه هو ثمرة اجتهادك وتفانيك في حفظ وإتقان كتاب الله
              </p>
            </div>
          </div>

          {/* Indicators, Leaderboard Link & Refresh */}
          <div className="flex items-center gap-3 self-start sm:self-auto shrink-0 flex-wrap">
            {/* Unlocked Badges */}
            <div className="bg-white/95 border border-amber-200/80 shadow-2xs rounded-2xl py-2 px-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-500 border border-amber-200/60 flex items-center justify-center shrink-0">
                <Medal className="w-5 h-5 text-amber-500" />
              </div>
              <div className="text-right">
                <div className="text-base sm:text-lg font-black font-mono text-amber-900 leading-tight">
                  {unlockedBadges.length} <span className="text-xs font-bold text-amber-700">أوسمة</span>
                </div>
                <div className="text-[10px] text-amber-700 font-bold">أوسمة حققتها</div>
              </div>
            </div>

            {/* Target Badges */}
            <div className="hidden sm:flex bg-white/95 border border-emerald-200/80 shadow-2xs rounded-2xl py-2 px-3.5 items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60 flex items-center justify-center shrink-0">
                <Award className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="text-right">
                <div className="text-base sm:text-lg font-black font-mono text-emerald-900 leading-tight">
                  {badges.length - unlockedBadges.length} <span className="text-xs font-bold text-emerald-700">أوسمة</span>
                </div>
                <div className="text-[10px] text-emerald-700 font-bold">بانتظار همتك</div>
              </div>
            </div>

            {/* Leaderboard Button */}
            <Link
              href={APP_ROUTES.LEADERBOARD}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-3.5 bg-[#C28E5C] hover:bg-[#a87545] active:scale-95 text-white font-bold rounded-2xl text-xs shadow-2xs transition-all cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 text-white" />
              <span>لوحة المتفوقين</span>
              <ArrowLeft className="w-3 h-3 text-white" />
            </Link>

            {/* Silent Refresh Button */}
            <button
              type="button"
              onClick={() => loadJourney(true)}
              disabled={refreshing}
              className="p-2.5 rounded-xl bg-white border border-stone-200 text-stone-400 hover:text-stone-700 hover:bg-stone-50 transition-all shadow-2xs cursor-pointer active:scale-95 disabled:opacity-50"
              title="تحديث الأوسمة"
            >
              <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-700' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Badges Grid */}
      <div className="space-y-6">
        <MotivationalBadgesGrid badges={badges} />
      </div>
    </div>
  );
};
