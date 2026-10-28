'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  FileCheck2,
  RotateCw,
  Award,
  BookOpen,
  Sparkles,
  AlertCircle,
  Loader2,
  Star,
  Heart,
  GraduationCap,
} from 'lucide-react';
import { StudentJourneyData } from '../types/student-portal.types';
import { studentPortalService } from '../services/student-portal.service';
import { TeacherFeedbackCard } from '../components/TeacherFeedbackCard';

export const StudentRecordsView: React.FC = () => {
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
      setError(err?.message || 'فشل في استرجاع سجل التسميع');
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
          جاري فتح دفتر التسميع وملاحظات الشيخ...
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
          تعذر فتح سجل التسميع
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

  const { student, stats } = data;
  const halaqahName = student.currentHalaqah?.name || 'حلقة عامة';
  const teacherName = student.currentHalaqah?.teacher?.name || 'الشيخ المحفّظ';

  return (
    <div className="space-y-6 animate-in fade-in duration-300 [direction:rtl]">
      {/* Header Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-[#1C4B33] text-white p-6 sm:p-8 shadow-xs border border-[#143725]">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-5 border-b border-white/10">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-[#C28E5C] text-xs font-semibold border border-white/10">
              <FileCheck2 className="w-3.5 h-3.5 text-[#C28E5C]" />
              <span>دَفْتَرُ التَّسْمِيعِ وَتَوْجِيهَاتُ الشَّيْخِ</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
              سِجِلُّ تَسْمِيعِكَ مَعَ الشَّيْخِ 📝
            </h1>

            <p className="text-xs sm:text-sm text-stone-200/90 font-normal leading-relaxed">
              «{halaqahName}» بإشراف {teacherName} • راجع درجات جلساتك وملاحظات شيخك لتحسين تجويدك وأدائك.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadJourney(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 active:scale-95 text-white rounded-xl text-xs font-semibold backdrop-blur-md transition-all border border-white/15 cursor-pointer disabled:opacity-50 self-start sm:self-auto shrink-0"
          >
            <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#C28E5C]' : ''}`} />
            <span>{refreshing ? 'جاري التحديث...' : 'تحديث السجل'}</span>
          </button>
        </div>

        {/* Quick Highlights */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5">
          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center justify-center shrink-0">
              <Star className="w-5 h-5 fill-amber-300 text-amber-300" />
            </div>
            <div>
              <div className="text-xl font-bold font-mono text-white tracking-tight">
                {stats.recentAvgScore ? `${Math.round(stats.recentAvgScore)}%` : '100%'}
              </div>
              <div className="text-xs text-stone-200 font-medium">متوسط درجات التسميع</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-400/20 text-rose-300 border border-rose-400/30 flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5 fill-rose-300" />
            </div>
            <div>
              <div className="text-xl font-bold font-mono text-white tracking-tight">
                {stats.attendanceRate}%
              </div>
              <div className="text-xs text-stone-200 font-medium">نسبة المواظبة والحضور</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <div className="text-xl font-bold font-mono text-white tracking-tight truncate max-w-[150px]">
                {halaqahName}
              </div>
              <div className="text-xs text-stone-200 font-medium">حلقتك القرآنية الحالية</div>
            </div>
          </div>
        </div>
      </div>

      {/* Teacher Feedback & Recitations Log */}
      <div className="space-y-6">
        <TeacherFeedbackCard stats={stats} halaqah={student.currentHalaqah} />
      </div>
    </div>
  );
};
