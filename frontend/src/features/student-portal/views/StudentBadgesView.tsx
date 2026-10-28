'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Trophy,
  RotateCw,
  Award,
  Sparkles,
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
  const unlockedBadges = badges.filter((b) => b.unlocked);

  return (
    <div className="space-y-6 animate-in fade-in duration-300 [direction:rtl]">
      {/* Header Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-[#1C4B33] text-white p-6 sm:p-8 shadow-xs border border-[#143725]">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-5 border-b border-white/10">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-[#C28E5C] text-xs font-semibold border border-white/10">
              <Trophy className="w-3.5 h-3.5 text-[#C28E5C]" />
              <span>خِزَانَةُ الأَوْسِمَةِ وَلَوْحَةُ الشَّرَفِ</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
              أَوْسِمَتُكَ القُرْآنِيَّةُ يَا {student.name?.split(' ')[0] || 'بطل'} 🏆
            </h1>

            <p className="text-xs sm:text-sm text-stone-200/90 font-normal leading-relaxed">
              كل وسام تحصل عليه هو ثمرة اجتهادك والتزامك بتلاوة وحفظ كتاب الله.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
            <Link
              href={APP_ROUTES.LEADERBOARD}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#C28E5C] hover:bg-[#a87545] active:scale-95 text-[#1C4B33] font-bold rounded-xl text-xs shadow-xs transition-all"
            >
              <Crown className="w-3.5 h-3.5 text-[#1C4B33]" />
              <span>لوحة المتفوقين</span>
              <ArrowLeft className="w-3 h-3 text-[#1C4B33]" />
            </Link>

            <button
              type="button"
              onClick={() => loadJourney(true)}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 active:scale-95 text-white rounded-xl text-xs font-semibold backdrop-blur-md transition-all border border-white/15 cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#C28E5C]' : ''}`} />
              <span>{refreshing ? 'جاري التحديث...' : 'تحديث الأوسمة'}</span>
            </button>
          </div>
        </div>

        {/* Badges Summary Counts */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5">
          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center justify-center shrink-0">
              <Medal className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="text-xl font-bold font-mono text-white tracking-tight">
                {unlockedBadges.length} <span className="text-xs font-normal text-amber-200">أوسمة</span>
              </div>
              <div className="text-xs text-stone-200 font-medium">أوسمة حققتها حتى الآن</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <div className="text-xl font-bold font-mono text-white tracking-tight">
                {badges.length - unlockedBadges.length} <span className="text-xs font-normal text-emerald-200">أوسمة</span>
              </div>
              <div className="text-xs text-stone-200 font-medium">أوسمة قادمة بانتظار همتك</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-purple-400/20 text-purple-300 border border-purple-400/30 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-purple-300" />
            </div>
            <div>
              <div className="text-xl font-bold font-mono text-white tracking-tight">
                {badges.length > 0 ? Math.round((unlockedBadges.length / badges.length) * 100) : 0}%
              </div>
              <div className="text-xs text-stone-200 font-medium">نسبة اكتمال خزانة الأوسمة</div>
            </div>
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
