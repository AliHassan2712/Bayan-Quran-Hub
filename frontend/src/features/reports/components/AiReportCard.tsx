'use client';

import React from 'react';
import {
  BookOpen,
  Award,
  Sparkles,
  CalendarCheck,
  CheckCircle2,
  Printer,
  User,
  GraduationCap,
  HeartHandshake,
  Target,
} from 'lucide-react';
import { StudentMonthlyReportResponse } from '../types/report.types';

interface AiReportCardProps {
  data: StudentMonthlyReportResponse;
  onRegenerate?: () => void;
  isGenerating?: boolean;
}

export const AiReportCard: React.FC<AiReportCardProps> = ({
  data,
  onRegenerate,
  isGenerating,
}) => {
  const { context: ctx, report } = data;

  const handlePrint = () => {
    window.print();
  };

  const getGradeStyle = (grade: string) => {
    if (grade.includes('A+')) return 'bg-emerald-800 text-white border-emerald-900';
    if (grade.includes('A')) return 'bg-[#1C4B33] text-white border-[#153826]';
    if (grade.includes('B+')) return 'bg-[#C28E5C] text-white border-[#A67547]';
    return 'bg-amber-700 text-white border-amber-800';
  };

  return (
    <div className="bg-white rounded-3xl border border-[#C28E5C]/35 shadow-sm overflow-hidden text-stone-900 [direction:rtl]">
      {/* Top Quranic Decorative Ribbon */}
      <div className="h-2 bg-linear-to-r from-[#1C4B33] via-[#C28E5C] to-[#1C4B33]" />

      {/* Action Header (Hidden in Print) */}
      <div className="p-4 sm:p-5 border-b border-stone-200/90 bg-[#FAF7F2] flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2 text-xs font-black text-[#1C4B33]">
          <Sparkles className="w-4 h-4 text-[#C28E5C]" />
          <span>
            {report.generatedByAI
              ? 'تقرير تحليلي بالذكاء الاصطناعي (Gemini AI)'
              : 'تقرير تحليلي تربوي'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              disabled={isGenerating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-stone-700 bg-white border border-stone-300 hover:bg-[#FAF5EB] rounded-xl transition-all cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C28E5C]" />
              <span>إعادة التحليل</span>
            </button>
          )}

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-black text-white bg-[#1C4B33] hover:bg-[#153826] active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>طباعة التقرير / PDF</span>
          </button>
        </div>
      </div>

      {/* Main Report Body */}
      <div className="p-6 sm:p-8 space-y-6 print:p-4 print:space-y-4">
        {/* Header: Student & Center Identity */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-6 border-b border-stone-200">
          <div className="flex items-center gap-3.5 text-center sm:text-right">
            <div className="w-13 h-13 rounded-2xl bg-[#1C4B33] text-[#F5DEB3] flex items-center justify-center font-black shadow-xs border border-[#C28E5C]/40 shrink-0">
              <BookOpen className="w-6 h-6 text-[#C28E5C]" />
            </div>
            <div>
              <span className="text-xs font-black text-[#8A633B] block">
                مَنَصَّةُ بَيَانٍ لِحِلَقِ القُرْآنِ الكَرِيمِ
              </span>
              <h2 className="text-lg sm:text-xl font-black text-[#1C4B33] mt-0.5">
                تقرير الأداء القرآني — {ctx.studentName}
              </h2>
              <span className="text-xs text-stone-600 block mt-0.5">
                حلقة: <strong className="text-stone-900">{ctx.halaqahName}</strong> • الشيخ:{' '}
                <strong className="text-stone-900">{ctx.teacherName}</strong>
              </span>
            </div>
          </div>

          {/* Grade Ribbon */}
          <div className="text-center sm:text-left shrink-0">
            <span className="text-[11px] font-bold text-stone-600 block mb-1">التقدير العام:</span>
            <span
              className={`inline-block px-4 py-2 rounded-2xl font-black text-xs sm:text-sm border shadow-2xs ${getGradeStyle(
                report.overallGrade
              )}`}
            >
              ⭐ {report.overallGrade}
            </span>
          </div>
        </div>

        {/* 3 Real Numerical Metrics */}
        <div className="grid grid-cols-3 gap-3">
          {/* Average Recitation */}
          <div className="p-3.5 rounded-2xl bg-[#FAF5EB] border border-[#C28E5C]/30 text-center">
            <span className="text-[11px] font-bold text-[#8A633B] block mb-1">متوسط التسميع</span>
            <span className="text-xl sm:text-2xl font-black font-mono text-[#1C4B33]">
              {ctx.recitationSummary.totalSessions > 0
                ? `${ctx.recitationSummary.averageScore}%`
                : '—'}
            </span>
            <span className="text-[10px] text-stone-600 block mt-0.5">
              {ctx.recitationSummary.totalSessions} جلسات مسجلة
            </span>
          </div>

          {/* Attendance Rate */}
          <div className="p-3.5 rounded-2xl bg-[#FAF5EB] border border-[#C28E5C]/30 text-center">
            <span className="text-[11px] font-bold text-[#8A633B] block mb-1">نسبة الحضور</span>
            <span className="text-xl sm:text-2xl font-black font-mono text-emerald-800">
              {ctx.attendanceSummary.totalDays > 0
                ? `${ctx.attendanceSummary.attendanceRate}%`
                : '—'}
            </span>
            <span className="text-[10px] text-stone-600 block mt-0.5">
              {ctx.attendanceSummary.totalDays} أيام مسجلة
            </span>
          </div>

          {/* Memorized Level */}
          <div className="p-3.5 rounded-2xl bg-[#FAF5EB] border border-[#C28E5C]/30 text-center">
            <span className="text-[11px] font-bold text-[#8A633B] block mb-1">المحفوظ المعتمد</span>
            <span className="text-xl sm:text-2xl font-black font-mono text-stone-900">
              {ctx.memorizedJuzCount}{' '}
              <span className="text-xs font-normal text-stone-600">/ 30 جزءاً</span>
            </span>
            <span className="text-[10px] text-stone-600 block mt-0.5">
              {ctx.currentLevel}
            </span>
          </div>
        </div>

        {/* 1. Executive Summary */}
        <div className="p-4 sm:p-5 rounded-2xl bg-linear-to-b from-[#FAF7F2] to-white border border-[#C28E5C]/30 space-y-1.5">
          <h3 className="text-xs font-black text-[#1C4B33] flex items-center gap-1.5">
            <Award className="w-4 h-4 text-[#C28E5C]" />
            <span>التقييم والخلاصة التربوية:</span>
          </h3>
          <p className="text-xs sm:text-sm text-stone-900 font-medium leading-relaxed">
            {report.executiveSummary}
          </p>
        </div>

        {/* 2. Memorization & Tajweed Diagnostics */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-stone-200/90 space-y-1.5">
            <span className="text-xs font-black text-[#1C4B33] block">
              📖 جودة الحفظ والرسوخ:
            </span>
            <p className="text-xs text-stone-800 font-medium leading-relaxed">
              {report.memorizationAnalysis}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-stone-200/90 space-y-1.5">
            <span className="text-xs font-black text-[#1C4B33] block">
              🎙️ أحكام التجويد ومخارج الحروف:
            </span>
            <p className="text-xs text-stone-800 font-medium leading-relaxed">
              {report.tajweedAnalysis}
            </p>
          </div>
        </div>

        {/* 3. Strengths & Improvements */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Strengths */}
          <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-2">
            <span className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
              <span>أبرز نقاط التميز والهمة:</span>
            </span>
            <ul className="space-y-1">
              {report.keyStrengths.map((s, i) => (
                <li key={i} className="text-xs text-emerald-950 font-bold flex items-start gap-1.5">
                  <span className="text-emerald-700">•</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Improvements */}
          <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-2">
            <span className="text-xs font-black text-amber-950 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-amber-700" />
              <span>مجالات العناية والتثبيت:</span>
            </span>
            <ul className="space-y-1">
              {report.areasForImprovement.map((area, i) => (
                <li key={i} className="text-xs text-amber-950 font-bold flex items-start gap-1.5">
                  <span className="text-amber-700">•</span>
                  <span>{area}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* 4. Guidance for Teacher & Family */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-[#FAF5EB] border border-[#C28E5C]/35 space-y-1.5">
            <span className="text-xs font-black text-[#1C4B33] flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-[#C28E5C]" />
              <span>توجيهات الشيخ داخل الحلقة:</span>
            </span>
            <p className="text-xs text-stone-900 font-medium leading-relaxed">
              {report.teacherRecommendations}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF5EB] border border-[#C28E5C]/35 space-y-1.5">
            <span className="text-xs font-black text-[#1C4B33] flex items-center gap-1.5">
              <HeartHandshake className="w-3.5 h-3.5 text-[#C28E5C]" />
              <span>رسالة التكريم والتوجيه للأسرة:</span>
            </span>
            <p className="text-xs text-stone-900 font-medium leading-relaxed">
              {report.parentGuidance}
            </p>
          </div>
        </div>

        {/* 5. Next Month Milestone */}
        <div className="p-4 rounded-2xl bg-[#1C4B33] text-white flex items-center justify-between gap-3 shadow-xs">
          <div>
            <span className="text-[11px] font-bold text-[#F5DEB3] block">
              المستهدف القرآني المقترح للشهر القادم:
            </span>
            <p className="text-xs sm:text-sm font-bold mt-0.5">
              🎯 {report.nextMonthMilestone}
            </p>
          </div>
          <div className="text-2xl shrink-0">🌟</div>
        </div>

        {/* Signatures Footer (Visible in Print) */}
        <div className="hidden print:grid grid-cols-2 pt-6 border-t border-stone-200 text-center text-xs text-stone-600 font-bold">
          <div>
            <span className="block mb-6">ختم وتوقيع الشيخ المحفظ:</span>
            <span className="font-serif text-sm text-[#1C4B33]">الشيخ {ctx.teacherName}</span>
          </div>
          <div>
            <span className="block mb-6">اعتماد إدارة شؤون الحلقات:</span>
            <span className="font-serif text-sm text-[#1C4B33]">مركز بَيَان</span>
          </div>
        </div>
      </div>
    </div>
  );
};
