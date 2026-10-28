'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Sparkles,
  Flame,
  RotateCw,
  Award,
  AlertCircle,
  Loader2,
  Heart,
  UserCheck,
  Crown,
  Star,
  BookOpen,
} from 'lucide-react';
import { StudentJourneyData } from '../types/student-portal.types';
import { studentPortalService } from '../services/student-portal.service';
import { QuranJuzTracker } from '../components/QuranJuzTracker';
import { TodayTargetCard } from '../components/TodayTargetCard';
import { MotivationalBadgesGrid } from '../components/MotivationalBadgesGrid';
import { TeacherFeedbackCard } from '../components/TeacherFeedbackCard';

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
        <div className="w-16 h-16 rounded-2xl bg-bayan-olive/8 border border-bayan-olive/15 flex items-center justify-center mb-4">
          <Loader2 className="w-8 h-8 text-bayan-olive animate-spin" />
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
          className="px-6 py-2.5 bg-bayan-olive hover:bg-bayan-olive-900 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer active:scale-95"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const { student, journey, todayTarget, stats, badges, availableStudents } = data;
  const firstName = student.name ? student.name.split(' ')[0] : 'يا بطل';

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Student Switcher Bar (for Parent or Supervisor multi-student review) */}
      {availableStudents && availableStudents.length > 0 && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-bayan-olive" />
            <span className="text-xs font-semibold text-slate-700">
              معاينة حساب الطالب الحالي:
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedStudentId || student.id}
              onChange={(e) => handleStudentSwitch(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold py-1.5 px-3 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-bayan-olive/30 shadow-2xs cursor-pointer"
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

      {/* Hero Welcome Banner: "روضة القرآن الكريم" (Serene, Encouraging for Children) */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#143725] via-[#1C4B33] to-[#255C40] text-white p-6 sm:p-8 lg:p-9 shadow-sm border border-emerald-900/30">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-white/10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-amber-200 text-xs font-semibold border border-amber-300/20">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>رَوْضَةُ القُرْآنِ الكَرِيمِ • رحلة البطل القرآني</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
              أَهْلاً بِكَ يَا بَطَلَ القُرْآنِ، {firstName}! 🌿
            </h1>

            <p className="text-xs sm:text-sm text-emerald-100/90 font-medium leading-relaxed">
              «خَيْرُكُمْ مَنْ تَعَلَّمَ القُرْآنَ وَعَلَّمَهُ» — واصل همتك العالية اليوم، فكل آية تحفظها وترتلها ترتقي بها درجات في الجنة!
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => loadJourney(selectedStudentId, true)}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white/12 hover:bg-white/20 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-semibold backdrop-blur-md transition-all border border-white/15 shadow-2xs cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-amber-300' : ''}`} />
              <span>{refreshing ? 'جاري التحديث...' : 'تحديث رحلتي'}</span>
            </button>
          </div>
        </div>

        {/* 4 Encouraging Milestone Tokens */}
        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-6">
          {/* Token 1: Streak */}
          <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center gap-3.5 transition-all hover:bg-white/15">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 fill-amber-400" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-extrabold font-sans text-amber-200 tracking-tight">
                {stats.streakDays} <span className="text-xs font-semibold text-amber-100/80">أيام</span>
              </div>
              <div className="text-xs font-medium text-emerald-100/90 mt-0.5">
                سلسلة الالتزام المستمر
              </div>
            </div>
          </div>

          {/* Token 2: Memorized Ajza */}
          <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center gap-3.5 transition-all hover:bg-white/15">
            <div className="w-10 h-10 rounded-xl bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-extrabold font-sans text-white tracking-tight">
                {journey.memorizedAjza} <span className="text-xs font-semibold text-emerald-200/80">من 30</span>
              </div>
              <div className="text-xs font-medium text-emerald-100/90 mt-0.5">
                أجزاء محفوظة ومتقنة
              </div>
            </div>
          </div>

          {/* Token 3: Attendance */}
          <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center gap-3.5 transition-all hover:bg-white/15">
            <div className="w-10 h-10 rounded-xl bg-rose-400/20 text-rose-300 border border-rose-400/30 flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5 fill-rose-300" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-extrabold font-sans text-white tracking-tight">
                {stats.attendanceRate}%
              </div>
              <div className="text-xs font-medium text-emerald-100/90 mt-0.5">
                نسبة المواظبة والحضور
              </div>
            </div>
          </div>

          {/* Token 4: Score */}
          <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center gap-3.5 transition-all hover:bg-white/15">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center justify-center shrink-0">
              <Star className="w-5 h-5 fill-amber-300 text-amber-300" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-extrabold font-sans text-amber-200 tracking-tight">
                {stats.recentAvgScore}%
              </div>
              <div className="text-xs font-medium text-emerald-100/90 mt-0.5">
                متوسط درجات التسميع
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 1. Today's Quran Mission Card */}
      <TodayTargetCard
        target={todayTarget}
        onRefresh={() => loadJourney(selectedStudentId, true)}
      />

      {/* 2. 30-Juz Visual Journey Map */}
      <QuranJuzTracker
        juzMap={journey.juzMap}
        memorizedCount={journey.memorizedAjza}
        completionPercentage={journey.completionPercentage}
      />

      {/* 3. Teacher Feedback & Halaqah Details */}
      <TeacherFeedbackCard stats={stats} halaqah={student.currentHalaqah} />

      {/* 4. Motivational Quranic Badges */}
      <MotivationalBadgesGrid badges={badges} />
    </div>
  );
};
