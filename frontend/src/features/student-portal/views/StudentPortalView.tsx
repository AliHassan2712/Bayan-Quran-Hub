'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Sparkles,
  Flame,
  RotateCw,
  Star,
  AlertCircle,
  Loader2,
  Heart,
  UserCheck,
  Crown,
  BookOpen,
} from 'lucide-react';
import { StudentJourneyData } from '../types/student-portal.types';
import { studentPortalService } from '../services/student-portal.service';
import { TodayTargetCard } from '../components/TodayTargetCard';

export const StudentPortalView: React.FC = () => {
  const [data, setData] = useState<StudentJourneyData | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadJourney = useCallback(async (studentId?: string, isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const result = await studentPortalService.getJourney(studentId);
      setData(result);
      if (result.student?._id) {
        setSelectedStudentId(result.student._id);
      }
    } catch (err: any) {
      setError(err?.message || 'فشل في استرجاع رحلتك القرآنية');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadJourney();
  }, [loadJourney]);

  const handleStudentSwitch = (newId: string) => {
    setSelectedStudentId(newId);
    loadJourney(newId, false);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-28 bg-white rounded-2xl border border-slate-200/70 shadow-xs">
        <div className="w-16 h-16 rounded-2xl bg-[#1C4B33]/10 border border-[#1C4B33]/15 flex items-center justify-center mb-4">
          <Loader2 className="w-8 h-8 text-[#1C4B33] animate-spin" />
        </div>
        <p className="text-base font-bold text-slate-800">
          جاري فتح مصحفك الشريف ورحلتك القرآنية...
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
          تعذر فتح روضة القرآن
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto mb-5 leading-relaxed">
          {error || 'يرجى التأكد من تسجيل دخولك بحساب طالب مفعل أو اختيار ابن ملحق بحلقة'}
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

  const { student, journey, todayTarget, stats, availableStudents } = data;
  const firstName = student.name ? student.name.split(' ')[0] : 'يا بطل';

  return (
    <div className="space-y-6 animate-in fade-in duration-300 [direction:rtl]">
      {/* Student Switcher Bar (for Parent or Supervisor multi-student review) */}
      {availableStudents && availableStudents.length > 1 && (
        <div className="bg-white border border-stone-200/80 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#1C4B33]" />
            <span className="text-xs font-semibold text-stone-700">
              معاينة حساب الطالب:
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedStudentId || student.id}
              onChange={(e) => handleStudentSwitch(e.target.value)}
              className="bg-stone-50 border border-stone-200 text-stone-800 text-xs font-semibold py-1.5 px-3 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#1C4B33]/20 shadow-2xs cursor-pointer"
            >
              {availableStudents.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.halaqahName})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Hero Welcome Banner: "روضة القرآن الكريم - ورد اليوم" */}
      <div className="relative rounded-3xl overflow-hidden bg-[#1C4B33] text-white p-6 sm:p-8 shadow-xs border border-[#143725]">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-5 border-b border-white/10">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-[#C28E5C] text-xs font-semibold border border-white/10">
              <Sparkles className="w-3.5 h-3.5 text-[#C28E5C]" />
              <span>وِرْدُ اليَوْمِ وَالمُصْحَفُ الشَّرِيفُ</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
              أَهْلاً بِكَ يَا بَطَلَ القُرْآنِ، {firstName}! 🌿
            </h1>

            <p className="text-xs sm:text-sm text-stone-200/90 font-normal leading-relaxed">
              «خَيْرُكُمْ مَنْ تَعَلَّمَ القُرْآنَ وَعَلَّمَهُ» • واصل همتك اليوم واقرأ وردك بتؤدة وإتقان واستعد للتسميع أمام شيخك.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => loadJourney(selectedStudentId, true)}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 active:scale-95 text-white rounded-xl text-xs font-semibold backdrop-blur-md transition-all border border-white/15 cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#C28E5C]' : ''}`} />
              <span>{refreshing ? 'جاري التحديث...' : 'تحديث وردي'}</span>
            </button>
          </div>
        </div>

        {/* 4 Encouraging Milestone Tokens */}
        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-3 pt-5">
          {/* Token 1: Streak */}
          <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 fill-amber-400" />
            </div>
            <div>
              <div className="text-lg sm:text-xl font-bold font-mono text-amber-200 tracking-tight">
                {stats.streakDays} <span className="text-[11px] font-normal text-amber-100/80">أيام</span>
              </div>
              <div className="text-[11px] text-stone-200 font-medium">سلسلة المواظبة</div>
            </div>
          </div>

          {/* Token 2: Memorized Ajza */}
          <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <Crown className="w-4 h-4 text-emerald-300" />
            </div>
            <div>
              <div className="text-lg sm:text-xl font-bold font-mono text-white tracking-tight">
                {journey.memorizedAjza} <span className="text-[11px] font-normal text-emerald-200/80">من 30</span>
              </div>
              <div className="text-[11px] text-stone-200 font-medium">أجزاء متقنة</div>
            </div>
          </div>

          {/* Token 3: Attendance */}
          <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-400/20 text-rose-300 border border-rose-400/30 flex items-center justify-center shrink-0">
              <Heart className="w-4 h-4 fill-rose-300" />
            </div>
            <div>
              <div className="text-lg sm:text-xl font-bold font-mono text-white tracking-tight">
                {stats.attendanceRate}%
              </div>
              <div className="text-[11px] text-stone-200 font-medium">نسبة الحضور</div>
            </div>
          </div>

          {/* Token 4: Score */}
          <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center justify-center shrink-0">
              <Star className="w-4 h-4 fill-amber-300 text-amber-300" />
            </div>
            <div>
              <div className="text-lg sm:text-xl font-bold font-mono text-white tracking-tight">
                {stats.recentAvgScore ? `${Math.round(stats.recentAvgScore)}%` : 'ممتاز'}
              </div>
              <div className="text-[11px] text-stone-200 font-medium">معدل التسميع</div>
            </div>
          </div>
        </div>
      </div>

      {/* Pure Focus on Today's Target & Quran Rehearsal (Zero in-page tabs) */}
      <div className="space-y-6">
        <TodayTargetCard
          target={todayTarget}
          onRefresh={() => loadJourney(selectedStudentId, true)}
        />
      </div>
    </div>
  );
};
