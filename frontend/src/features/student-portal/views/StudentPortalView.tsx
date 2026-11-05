'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  RotateCw,
  AlertCircle,
  Loader2,
  UserCheck,
} from 'lucide-react';
import { StudentJourneyData } from '../types/student-portal.types';
import { studentPortalService } from '../services/student-portal.service';
import { TodayTargetCard } from '../components/TodayTargetCard';
import { HalaqahScheduleCard } from '../components/HalaqahScheduleCard';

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
      <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-stone-200/60 shadow-xs">
        <Loader2 className="w-7 h-7 text-[#1C4B33] animate-spin mb-3" />
        <p className="text-sm font-semibold text-stone-800">
          جاري فتح روضة القرآن...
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
          تعذر فتح روضة القرآن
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

  const { student, journey, todayTarget, stats, availableStudents } = data;
  const firstName = student.name ? student.name.split(' ')[0] : 'يا بطل';
  const halaqahName = student.currentHalaqah?.name;
  const teacherName = student.currentHalaqah?.teacher?.name;

  return (
    <div className="space-y-6 animate-in fade-in duration-200 [direction:rtl] max-w-5xl mx-auto">
      {/* Student Switcher Bar (Only if multiple students assigned) */}
      {availableStudents && availableStudents.length > 1 && (
        <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#1C4B33]" />
            <span className="text-xs font-semibold text-stone-700">
              معاينة حساب الطالب:
            </span>
          </div>

          <select
            value={selectedStudentId || student.id}
            onChange={(e) => handleStudentSwitch(e.target.value)}
            className="bg-white border border-stone-200 text-stone-800 text-xs font-semibold py-1.5 px-3 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#1C4B33]/20 cursor-pointer"
          >
            {availableStudents.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name} ({st.halaqahName})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Apple-Style Quiet Page Header (No Artificial Box Container) */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1 pb-2">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-stone-500 flex items-center gap-2">
            <span>{halaqahName ? `حلقة ${halaqahName}` : 'حلقة القرآن الكريم'}</span>
            {teacherName && (
              <>
                <span className="text-stone-300">•</span>
                <span>الشيخ {teacherName}</span>
              </>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
            أهلاً بك يا {firstName}
          </h1>

          <p className="text-xs text-stone-500 font-normal">
            وردك اليومي مجدول وجاهز للمراجعة والتسميع.
          </p>
        </div>

        {/* Quiet Streak Token & Refresh */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <div className="inline-flex items-center gap-2 py-1.5 px-3 rounded-xl bg-amber-50/80 border border-amber-200/60 text-amber-900 text-xs font-bold">
            <span className="text-base leading-none">🔥</span>
            <span>{stats.streakDays} أيام مواظبة</span>
          </div>

          <div className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-xl bg-stone-100 text-stone-700 text-xs font-semibold">
            <span>{journey.memorizedAjza} من 30 جزءاً</span>
          </div>

          <button
            type="button"
            onClick={() => loadJourney(selectedStudentId, true)}
            disabled={refreshing}
            className="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
            title="تحديث الورد"
          >
            <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-stone-700' : ''}`} />
          </button>
        </div>
      </header>

      {/* Today's Target Card */}
      <TodayTargetCard
        target={todayTarget}
        onRefresh={() => loadJourney(selectedStudentId, true)}
      />

      {/* Halaqah Weekly Schedule Card */}
      <HalaqahScheduleCard currentHalaqah={student.currentHalaqah}
      />
    </div>
  );
};
