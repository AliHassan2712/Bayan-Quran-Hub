'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Sparkles,
  Flame,
  RotateCw,
  AlertCircle,
  Loader2,
  UserCheck,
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

  const { student, todayTarget, stats, availableStudents } = data;
  const firstName = student.name ? student.name.split(' ')[0] : 'يا بطل';
  const halaqahName = student.currentHalaqah?.name;
  const teacherName = student.currentHalaqah?.teacher?.name;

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

      {/* Luminous, Warm & Compact Child-Friendly Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-50/90 via-white to-amber-50/70 rounded-3xl p-5 sm:p-6 border border-emerald-100/90 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Greeting & Identity with Cheerful Quran Icon */}
          <div className="flex items-center gap-4">
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#1C4B33] to-[#286a48] text-[#C28E5C] flex items-center justify-center text-2xl shadow-xs shrink-0 border border-[#143725]">
              🌿
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100/80 text-emerald-800 border border-emerald-200/60">
                  روضة القرآن
                </span>
                <span className="text-[11px] font-semibold text-stone-500">
                  {halaqahName ? `حلقة ${halaqahName}` : 'الحلقات القرآنية'}
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
                أَهْلاً بِكَ يَا بَطَلَ القُرْآنِ، {firstName}! 🌟
              </h1>

              <p className="text-xs text-stone-600 font-medium leading-relaxed">
                {teacherName ? <span>مع الشيخ {teacherName} • </span> : null}
                واصل همتك اليوم واقرأ وردك بتؤدة وإتقان واستعد للتسميع
              </p>
            </div>
          </div>

          {/* Gamified Streak & Indicators */}
          <div className="flex items-center gap-3 self-start sm:self-auto shrink-0">
            {/* Streak Badge */}
            <div className="bg-white/95 border border-amber-200/80 shadow-2xs rounded-2xl py-2 px-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-500 border border-amber-200/60 flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5 fill-amber-400 text-amber-500 animate-pulse" />
              </div>
              <div className="text-right">
                <div className="text-base sm:text-lg font-black font-mono text-amber-900 leading-tight">
                  {stats.streakDays} <span className="text-xs font-bold text-amber-700">أيام</span>
                </div>
                <div className="text-[10px] text-amber-600 font-bold">سلسلة المواظبة 🔥</div>
              </div>
            </div>

            {/* Attendance Token */}
            <div className="hidden sm:flex bg-white/95 border border-emerald-200/80 shadow-2xs rounded-2xl py-2 px-3.5 items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="text-right">
                <div className="text-base sm:text-lg font-black font-mono text-emerald-900 leading-tight">
                  {stats.attendanceRate}%
                </div>
                <div className="text-[10px] text-emerald-700 font-bold">نسبة الحضور</div>
              </div>
            </div>

            {/* Silent Refresh Button */}
            <button
              type="button"
              onClick={() => loadJourney(selectedStudentId, true)}
              disabled={refreshing}
              className="p-2.5 rounded-xl bg-white border border-stone-200 text-stone-400 hover:text-stone-700 hover:bg-stone-50 transition-all shadow-2xs cursor-pointer active:scale-95 disabled:opacity-50"
              title="تحديث وردي"
            >
              <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-700' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Pure Focus on Today's Target & Quran Rehearsal */}
      <div className="space-y-6">
        <TodayTargetCard
          target={todayTarget}
          onRefresh={() => loadJourney(selectedStudentId, true)}
        />
      </div>
    </div>
  );
};
