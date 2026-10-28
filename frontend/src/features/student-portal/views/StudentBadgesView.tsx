'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  RotateCw,
  AlertCircle,
  Loader2,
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
      <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-stone-200/60 shadow-xs">
        <Loader2 className="w-7 h-7 text-[#1C4B33] animate-spin mb-3" />
        <p className="text-sm font-semibold text-stone-800">
          جاري فتح خزانة الأوسمة...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 rounded-2xl bg-white border border-stone-200 text-center max-w-md mx-auto shadow-xs">
        <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-stone-900 mb-1">
          تعذر فتح خزانة الأوسمة
        </h3>
        <p className="text-xs text-stone-500 mb-4 leading-relaxed">
          {error || 'يرجى التأكد من تسجيل دخولك بحساب طالب مفعل'}
        </p>
        <button
          type="button"
          onClick={() => loadJourney()}
          className="px-5 py-2 bg-[#1C4B33] hover:bg-[#143725] text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const { badges } = data;
  const unlockedBadges = badges.filter((b) => b.unlocked);

  return (
    <div className="space-y-6 animate-in fade-in duration-200 [direction:rtl] max-w-5xl mx-auto">
      {/* Apple-Style Quiet Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1 pb-2">
        <div className="space-y-1">
          <span className="text-xs font-semibold text-stone-500 block">
            لوحة الشرف والإنجازات
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
            أوسمتك القرآنية
          </h1>
          <p className="text-xs text-stone-500 font-normal">
            حققت {unlockedBadges.length} من {badges.length} أوسمة تكريمية حتى الآن.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <Link
            href={APP_ROUTES.LEADERBOARD}
            className="inline-flex items-center gap-1.5 py-1.5 px-3 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            <span>لوحة المتفوقين</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={() => loadJourney(true)}
            disabled={refreshing}
            className="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
            title="تحديث الأوسمة"
          >
            <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-stone-700' : ''}`} />
          </button>
        </div>
      </header>

      {/* Badges Grid */}
      <MotivationalBadgesGrid badges={badges} />
    </div>
  );
};
