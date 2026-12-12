'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Trophy,
  Crown,
  Printer,
  Loader2,
  AlertCircle,
  Users,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { LeaderboardResponseData } from '../types/leaderboard.types';
import { leaderboardService } from '../services/leaderboard.service';
import { LeaderboardPodium } from '../components/LeaderboardPodium';
import { LeaderboardTable } from '../components/LeaderboardTable';
import { PrintableLeaderboardPoster } from '../components/PrintableLeaderboardPoster';
import { useAuthSession } from '@/features/auth';
import { UserRole } from '@/shared';

export const LeaderboardView: React.FC = () => {
  const { user } = useAuthSession();
  const isTeacher = user?.role === UserRole.TEACHER;

  const [gender, setGender] = useState<'MALE' | 'FEMALE'>('MALE');
  const [period, setPeriod] = useState<'MONTHLY' | 'ALL_TIME'>('MONTHLY');
  const [scope, setScope] = useState<'MY_HALAQAH' | 'ALL'>(isTeacher && user?.halaqahId ? 'MY_HALAQAH' : 'ALL');
  const [data, setData] = useState<LeaderboardResponseData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [isPosterModalOpen, setIsPosterModalOpen] = useState(false);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const targetHalaqahId =
        isTeacher && scope === 'MY_HALAQAH' && user?.halaqahId ? user.halaqahId : undefined;
      const res = await leaderboardService.getLeaderboard(gender, period, 15, targetHalaqahId);
      setData(res);
    } catch (err: any) {
      console.error('[Leaderboard Load Error]:', err);
      setError(err?.message || 'فشل في تحميل لوحة الشرف وأوائل الطلاب');
    } finally {
      setLoading(false);
    }
  }, [gender, period, scope, isTeacher, user?.halaqahId]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const isFemale = gender === 'FEMALE';

  return (
    <div className="space-y-6 [direction:rtl]">
      {/* الشريط العلوي */}
      <div className="bg-gradient-to-r from-bayan-olive-950 via-bayan-olive-900 to-bayan-olive-800 rounded-3xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden border border-bayan-gold-500/20">
        <div className="absolute top-0 left-0 w-80 h-80 bg-bayan-gold-500/10 rounded-full blur-3xl -translate-x-20 -translate-y-20 pointer-events-none" />

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-bayan-gold-400 text-xs font-bold mb-3 border border-white/10">
              <Trophy className="w-3.5 h-3.5" />
              <span>«وَفِي ذَٰلِكَ فَلْيَتَنَافَسِ الْمُتَنَافِسُونَ»</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {isFemale ? 'لوحة شرف حافظات القرآن الكريم' : 'لوحة شرف فرسان القرآن الكريم'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 font-medium mt-1.5 max-w-2xl leading-relaxed">
              تكريم أوائل الحلقات القرآنية وفق معادلة الإتقان الشاملة: معدل درجات التسميع (40%)، مقدار المحفوظ المنجز (35%)، ونسبة الالتزام بالحضور والمواظبة (25%).
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsPosterModalOpen(true)}
            disabled={loading || !data}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-bayan-gold-500 text-bayan-olive-950 text-sm font-black shadow-md hover:bg-bayan-gold-400 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-4 h-4 text-bayan-olive-950" />
            <span>طباعة بوستر لوحة شرف المسجد</span>
          </button>
        </div>
      </div>

      {/* أزرار التبديل: تبويبات الجنس ومُرشّح الفترة */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-3 rounded-2xl border border-slate-200/90 shadow-2xs">
        {/* تبويبات الجنس */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setGender('MALE')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
              gender === 'MALE'
                ? 'bg-bayan-olive-900 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>🏆 فرسان القرآن (بنين)</span>
          </button>

          <button
            type="button"
            onClick={() => setGender('FEMALE')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
              gender === 'FEMALE'
                ? 'bg-pink-700 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>🌸 حافظات القرآن (بنات)</span>
          </button>
        </div>

        {/* محدد نطاق حلقة المعلم */}
        {isTeacher && user?.halaqahId && (
          <div className="flex items-center gap-1.5 p-1 bg-amber-50/80 border border-amber-300/80 rounded-xl">
            <button
              type="button"
              onClick={() => setScope('MY_HALAQAH')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                scope === 'MY_HALAQAH'
                  ? 'bg-bayan-olive-900 text-white shadow-2xs'
                  : 'text-amber-900 hover:text-bayan-olive-900'
              }`}
            >
              <span>🌟 طلاب حلقتي ({user.halaqahName || 'حلقتي'})</span>
            </button>
            <button
              type="button"
              onClick={() => setScope('ALL')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                scope === 'ALL'
                  ? 'bg-bayan-olive-900 text-white shadow-2xs'
                  : 'text-amber-900 hover:text-bayan-olive-900'
              }`}
            >
              <span>🏛️ ترتيب المجمع العام</span>
            </button>
          </div>
        )}

        {/* مبدّل الفترة الزمنية */}
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setPeriod('MONTHLY')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                period === 'MONTHLY'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              أوائل الشهر الحالي
            </button>

            <button
              type="button"
              onClick={() => setPeriod('ALL_TIME')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                period === 'ALL_TIME'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              لوحة الشرف العامة
            </button>
          </div>
        </div>
      </div>

      {/* لافتة الخطأ */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadLeaderboard}
            className="px-3 py-1 bg-white border border-rose-300 rounded-lg text-xs font-bold hover:bg-rose-100 transition-colors"
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {/* مؤشر التحميل */}
      {loading && !data && (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 shadow-2xs">
          <Loader2 className="w-9 h-9 animate-spin text-bayan-olive-900 mx-auto mb-3" />
          <h3 className="text-sm font-black text-slate-800">
            جاري احتساب وترتيب أوائل فرسان القرآن الكريم...
          </h3>
          <p className="text-xs text-slate-500 font-semibold mt-1">
            يتم فحص جلسات التسميع الحقيقية ونسب الالتزام بالحضور
          </p>
        </div>
      )}

      {/* العرض الرئيسي للوحة الصدارة */}
      {data && (
        <div className="space-y-6">
          {/* 1. منصة التتويج (أفضل 3 طلاب) */}
          <LeaderboardPodium podium={data.podium} gender={data.gender} />

          {/* 2. جدول أفضل 10 طلاب */}
          <LeaderboardTable students={data.leaderboard} gender={data.gender} />
        </div>
      )}

      {/* نافذة الملصق القابل للطباعة */}
      <PrintableLeaderboardPoster
        data={data}
        isOpen={isPosterModalOpen}
        onClose={() => setIsPosterModalOpen(false)}
      />
    </div>
  );
};
