'use client';

import React from 'react';
import {
  TrendingUp,
  Award,
  BookOpen,
  CalendarCheck,
  AlertTriangle,
  CheckCircle2,
  Users,
  ShieldCheck,
} from 'lucide-react';
import { InstitutionalAnalytics } from '../types/report.types';

interface AnalyticsOverviewViewProps {
  analytics: InstitutionalAnalytics;
}

export const AnalyticsOverviewView: React.FC<AnalyticsOverviewViewProps> = ({
  analytics,
}) => {
  const {
    weeklyProgress,
    levelDistribution,
    attendance,
    mistakeRatio,
    alerts,
    totalRecitationsCount,
  } = analytics;

  // Compute SVG line chart coordinates for 6-week recitation trend
  const maxScore = 100;
  const minScore = 60;
  const chartHeight = 140;
  const chartWidth = 500;

  const points = weeklyProgress.map((w, index) => {
    const x = (index / Math.max(1, weeklyProgress.length - 1)) * (chartWidth - 40) + 20;
    const clampedScore = Math.max(minScore, Math.min(maxScore, w.averageScore));
    const y = chartHeight - ((clampedScore - minScore) / (maxScore - minScore)) * (chartHeight - 30) - 15;
    return { x, y, score: w.averageScore, label: w.weekLabel, count: w.totalSessions };
  });

  const pathD = points.reduce((acc, p, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`, '');
  const areaD = points.length > 0
    ? `${pathD} L ${points[points.length - 1].x} ${chartHeight} L ${points[0].x} ${chartHeight} Z`
    : '';

  return (
    <div className="space-y-6 [direction:rtl]">
      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Recitations */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between text-stone-600 text-xs font-bold mb-2">
            <span>إجمالي جلسات التسميع</span>
            <BookOpen className="w-4 h-4 text-[#1C4B33]" />
          </div>
          <div className="text-2xl font-black font-mono text-stone-900">
            {totalRecitationsCount}
          </div>
          <span className="text-[11px] text-stone-600 block mt-1 font-medium">
            عبر كافة الحلقات النشطة
          </span>
        </div>

        {/* Overall Attendance Rate */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between text-stone-600 text-xs font-bold mb-2">
            <span>معدل الانضباط بالحضور</span>
            <CalendarCheck className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-black font-mono text-emerald-800">
            {attendance.overallRate}%
          </div>
          <span className="text-[11px] text-stone-600 block mt-1 font-medium">
            من إجمالي {attendance.total} تسجيل حضور
          </span>
        </div>

        {/* Tajweed Accuracy */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between text-stone-600 text-xs font-bold mb-2">
            <span>نسبة أخطاء التجويد</span>
            <Award className="w-4 h-4 text-[#C28E5C]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#8A633B]">
            {mistakeRatio.tajweedPercentage}%
          </div>
          <span className="text-[11px] text-stone-600 block mt-1 font-medium">
            مقابل {mistakeRatio.memorizationPercentage}% أخطاء حفظ
          </span>
        </div>

        {/* Alerts Resolved */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between text-stone-600 text-xs font-bold mb-2">
            <span>التنبيهات المعالجة</span>
            <ShieldCheck className="w-4 h-4 text-[#1C4B33]" />
          </div>
          <div className="text-2xl font-black font-mono text-stone-900">
            {alerts.resolved}{' '}
            <span className="text-xs font-normal text-stone-600">
              (من {alerts.open + alerts.resolved})
            </span>
          </div>
          <span className="text-[11px] text-stone-600 block mt-1 font-medium">
            تنبيهات الإنذار المبكر
          </span>
        </div>
      </div>

      {/* 2-Column Section: Recitation Trend + Level Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recitation Score Trend (8 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-stone-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-black text-[#1C4B33] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#C28E5C]" />
                <span>مسار درجات التسميع الأسبوعية (آخر ٦ أسابيع)</span>
              </h3>
              <p className="text-xs text-stone-600 mt-0.5">
                تتبع متوسط درجات الإتقان ونسب النجاح في حلقات المركز
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-stone-600">
              الهدف المؤسسي: 85%+
            </span>
          </div>

          {/* Native SVG Chart */}
          <div className="w-full overflow-x-auto py-2">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-40 overflow-visible"
            >
              <defs>
                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1C4B33" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#1C4B33" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              {[70, 80, 90, 100].map((gridScore) => {
                const y = chartHeight - ((gridScore - minScore) / (maxScore - minScore)) * (chartHeight - 30) - 15;
                return (
                  <g key={gridScore}>
                    <line
                      x1="10"
                      y1={y}
                      x2={chartWidth - 10}
                      y2={y}
                      stroke="#E5E7EB"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={chartWidth - 5}
                      y={y + 4}
                      fill="#9CA3AF"
                      fontSize="9"
                      fontFamily="monospace"
                      textAnchor="start"
                    >
                      {gridScore}%
                    </text>
                  </g>
                );
              })}

              {/* Area */}
              {areaD && <path d={areaD} fill="url(#chartGradient)" />}

              {/* Line */}
              {pathD && (
                <path
                  d={pathD}
                  fill="none"
                  stroke="#1C4B33"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data points */}
              {points.map((p, i) => (
                <g key={i}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="5"
                    fill="#C28E5C"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    className="cursor-pointer hover:scale-125 transition-transform"
                  />
                  <text
                    x={p.x}
                    y={p.y - 10}
                    fill="#1C4B33"
                    fontSize="10"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {p.score}%
                  </text>
                  <text
                    x={p.x}
                    y={chartHeight + 14}
                    fill="#6B7280"
                    fontSize="9"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {p.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {/* Bottom Indicators */}
          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-stone-100 text-center text-xs">
            {weeklyProgress.slice(-3).map((w, idx) => (
              <div key={idx} className="p-2 rounded-xl bg-[#FAF7F2]">
                <span className="block text-stone-600 text-[11px] font-bold">{w.weekLabel}</span>
                <span className="text-sm font-black text-[#1C4B33]">{w.averageScore}%</span>
                <span className="block text-[10px] text-stone-600">{w.totalSessions} جلسة</span>
              </div>
            ))}
          </div>
        </div>

        {/* Level Distribution (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-stone-200/90 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-black text-[#1C4B33] flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-[#C28E5C]" />
              <span>توزيع الطلاب حسب المستوى القرآني</span>
            </h3>
            <p className="text-xs text-stone-600 mb-5">
              نسب تمثيل المستويات من التلقين حتى مرحلة الإجازة
            </p>

            <div className="space-y-4">
              {levelDistribution.map((item, idx) => {
                const colors = [
                  'bg-[#1C4B33]',
                  'bg-[#C28E5C]',
                  'bg-emerald-700',
                  'bg-stone-700',
                  'bg-amber-700',
                ];
                const barColor = colors[idx % colors.length];

                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-stone-900">{item.level}</span>
                      <span className="font-mono text-stone-700">
                        {item.count} طالب ({item.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${barColor} rounded-full transition-all duration-500`}
                        style={{ width: `${Math.max(5, item.percentage)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 p-3.5 rounded-2xl bg-[#FAF5EB] border border-[#C28E5C]/30 text-xs text-[#8A633B] font-bold text-center">
            تحديث البيانات يتم بصورة آلية وفورية مع كل جلسة تسميع
          </div>
        </div>
      </div>

      {/* Attendance & Mistake Ratio Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Attendance Breakdown */}
        <div className="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-xs">
          <h3 className="text-sm font-black text-[#1C4B33] flex items-center gap-2 mb-4">
            <CalendarCheck className="w-4 h-4 text-[#C28E5C]" />
            <span>تفصيل سجلات الحضور والانضباط الشهري</span>
          </h3>

          <div className="grid grid-cols-4 gap-2 text-center mb-4">
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
              <span className="block text-[11px] font-bold text-emerald-800">حاضر</span>
              <span className="text-lg font-black font-mono text-emerald-950">
                {attendance.present}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
              <span className="block text-[11px] font-bold text-amber-800">متأخر</span>
              <span className="text-lg font-black font-mono text-amber-950">
                {attendance.late}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200">
              <span className="block text-[11px] font-bold text-rose-800">غائب</span>
              <span className="text-lg font-black font-mono text-rose-950">
                {attendance.absent}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200">
              <span className="block text-[11px] font-bold text-blue-800">معذور</span>
              <span className="text-lg font-black font-mono text-blue-950">
                {attendance.excused}
              </span>
            </div>
          </div>

          {/* Progress Bar of Present vs Absences */}
          <div className="w-full h-3 rounded-full bg-stone-100 overflow-hidden flex">
            <div
              className="bg-emerald-600 h-full"
              style={{
                width: `${Math.round(((attendance.present + attendance.late) / Math.max(1, attendance.total)) * 100)}%`,
              }}
              title="حضور والتزام"
            />
            <div
              className="bg-rose-500 h-full"
              style={{
                width: `${Math.round((attendance.absent / Math.max(1, attendance.total)) * 100)}%`,
              }}
              title="غياب"
            />
            <div
              className="bg-blue-400 h-full"
              style={{
                width: `${Math.round((attendance.excused / Math.max(1, attendance.total)) * 100)}%`,
              }}
              title="معذور"
            />
          </div>
        </div>

        {/* Mistake Distribution */}
        <div className="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-xs">
          <h3 className="text-sm font-black text-[#1C4B33] flex items-center gap-2 mb-4">
            <Award className="w-4 h-4 text-[#C28E5C]" />
            <span>تصنيف أخطاء التسميع (الحفظ مقابل التجويد)</span>
          </h3>

          <div className="space-y-4 mb-4">
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-stone-900">أخطاء التجويد والمخارج والأحكام</span>
                <span className="font-mono text-[#8A633B]">
                  {mistakeRatio.tajweedPercentage}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                <div
                  className="bg-[#C28E5C] h-full rounded-full"
                  style={{ width: `${mistakeRatio.tajweedPercentage}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-stone-900">أخطاء الحفظ والاسترجاع والتردد</span>
                <span className="font-mono text-[#1C4B33]">
                  {mistakeRatio.memorizationPercentage}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                <div
                  className="bg-[#1C4B33] h-full rounded-full"
                  style={{ width: `${mistakeRatio.memorizationPercentage}%` }}
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-stone-600 leading-relaxed font-medium">
            تساعد هذه النسبة المشرف التعليمي على توجيه المعلمين لتكثيف تدريبات المخارج وأحكام التلاوة، أو توجيههم لزيادة وتيرة المراجعة التراكمية.
          </p>
        </div>
      </div>
    </div>
  );
};
