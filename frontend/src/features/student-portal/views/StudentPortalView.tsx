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
      <div className="flex flex-col items-center justify-center py-28 bg-white rounded-3xl border border-stone-200/80 shadow-xs">
        <Loader2 className="w-10 h-10 text-[#1C4B33] animate-spin mb-3" />
        <p className="text-base font-black text-stone-800">
          جاري فتح مصحفك ورحلتك القرآنية...
        </p>
        <span className="text-xs text-stone-400 mt-1">«بَيَان» رفيقك في إتقان كتاب الله</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 rounded-3xl bg-[#FAF5EB] border border-[#C28E5C]/30 text-center">
        <AlertCircle className="w-10 h-10 text-[#8A633B] mx-auto mb-3" />
        <h3 className="text-base font-black text-stone-800 mb-1">
          تعذر فتح واجهة الطالب
        </h3>
        <p className="text-xs text-stone-600 max-w-md mx-auto mb-4">
          {error || 'يرجى التأكد من تسجيل دخولك بحساب طالب مفعل'}
        </p>
        <button
          type="button"
          onClick={() => loadJourney()}
          className="px-5 py-2.5 bg-[#1C4B33] text-white rounded-xl text-xs font-bold hover:bg-[#153826] transition-colors cursor-pointer"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const { student, journey, todayTarget, stats, badges, availableStudents } = data;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Student Switcher Bar (for Preview by Admin, Supervisor or Parents with multiple children) */}
      {availableStudents && availableStudents.length > 0 && (
        <div className="bg-[#FAF5EB] border border-[#C28E5C]/35 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#8A633B]" />
            <span className="text-xs font-bold text-[#5C4321]">
              معاينة حساب الطالب النشط:
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedStudentId || student.id}
              onChange={(e) => handleStudentSwitch(e.target.value)}
              className="bg-white border border-[#C28E5C]/40 text-stone-800 text-xs font-bold py-1.5 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1C4B33] cursor-pointer"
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

      {/* Hero Welcome Banner */}
      <div className="bg-linear-to-l from-[#163826] via-[#1C4B33] to-[#255C3E] text-white rounded-3xl p-6 sm:p-8 shadow-md relative overflow-hidden">
        {/* Subtle decorative circles */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#C28E5C]/15 rounded-full blur-2xl -ml-16 -mb-16 pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 text-[#F5DEB3] text-xs font-bold mb-3 border border-[#C28E5C]/30 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#C28E5C]" />
              <span>مرحباً بك في روضة القرآن الكريم</span>
            </div>

            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white">
              أهلاً بك يا بطل القرآن، {student.name}! 🌟
            </h1>

            <p className="text-xs sm:text-sm text-white font-medium mt-2 max-w-xl leading-relaxed">
              «خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ» — واصل همتك العالية في التسميع والمراجعة اليومية لتصل إلى تاج الختمة المباركة.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => loadJourney(selectedStudentId, true)}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/20 hover:bg-white/25 active:scale-98 text-white rounded-2xl text-xs font-bold backdrop-blur-xs transition-all border border-white/30 cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>تحديث</span>
            </button>
          </div>
        </div>

        {/* Gamified Metric Badges Strip */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-white/20">
          {/* Streak Counter */}
          <div className="p-3 rounded-2xl bg-black/30 border border-white/15 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C28E5C]/30 text-[#F5DEB3] flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 fill-[#C28E5C]" />
            </div>
            <div>
              <div className="text-lg font-black font-mono text-[#F5DEB3]">
                {stats.streakDays} أيام
              </div>
              <div className="text-xs text-white font-bold">
                سلسلة الالتزام
              </div>
            </div>
          </div>

          {/* Memorized Ajza */}
          <div className="p-3 rounded-2xl bg-black/30 border border-white/15 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 text-emerald-300 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-black font-mono text-white">
                {journey.memorizedAjza} من 30
              </div>
              <div className="text-xs text-white font-bold">
                أجزاء محفوظة
              </div>
            </div>
          </div>

          {/* Attendance Rate */}
          <div className="p-3 rounded-2xl bg-black/30 border border-white/15 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/30 text-emerald-300 flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5 fill-emerald-300" />
            </div>
            <div>
              <div className="text-lg font-black font-mono text-white">
                {stats.attendanceRate}%
              </div>
              <div className="text-xs text-white font-bold">
                نسبة المواظبة
              </div>
            </div>
          </div>

          {/* Recent Average Score */}
          <div className="p-3 rounded-2xl bg-black/30 border border-white/15 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C28E5C]/30 text-[#F5DEB3] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-[#F5DEB3]" />
            </div>
            <div>
              <div className="text-lg font-black font-mono text-[#F5DEB3]">
                {stats.recentAvgScore}%
              </div>
              <div className="text-xs text-white font-bold">
                متوسط التسميع
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 1. Today's Quran Target Card */}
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
