'use client';

import React, { useState } from 'react';
import {
  GraduationCap,
  BookOpen,
  Sparkles,
  TrendingUp,
  Calendar,
  CheckCircle2,
  Award,
  Clock,
  ArrowUpRight,
  BarChart3,
  Flame,
} from 'lucide-react';

export const DashboardStatsOverview: React.FC = () => {
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'term'>('week');

  // Weekly sessions data for bar chart
  const weeklyData = [
    { day: 'السبت', sessions: 54, attendance: 96, height: '78%' },
    { day: 'الأحد', sessions: 62, attendance: 98, height: '90%' },
    { day: 'الإثنين', sessions: 58, attendance: 94, height: '84%' },
    { day: 'الثلاثاء', sessions: 65, attendance: 97, height: '94%' },
    { day: 'الأربعاء', sessions: 70, attendance: 99, height: '100%' },
    { day: 'الخميس', sessions: 51, attendance: 92, height: '74%' },
  ];

  // Memorization tiers in the Quran center
  const memorizationTiers = [
    { label: 'الخاتمون لكتاب الله كاملاً', count: 14, percent: 10, color: 'bg-bayan-gold-500' },
    { label: 'مرحلة 20 جزءاً فما فوق', count: 32, percent: 22, color: 'bg-bayan-olive-800' },
    { label: 'مرحلة 10 أجزاء إلى 19 جزءاً', count: 45, percent: 30, color: 'bg-emerald-600' },
    { label: 'مرحلة أجزاء (عمّ وتبارك)', count: 57, percent: 38, color: 'bg-slate-400' },
  ];

  // Top performing halaqat
  const topHalaqat = [
    {
      name: 'حلقة الإتقان والتجويد',
      sheikh: 'الشيخ أحمد المصطفى',
      studentsCount: 15,
      masteryRate: '98.5%',
      pagesThisWeek: 420,
    },
    {
      name: 'حلقة النور والبيان',
      sheikh: 'الشيخ بلال العمري',
      studentsCount: 14,
      masteryRate: '97.2%',
      pagesThisWeek: 390,
    },
    {
      name: 'حلقة الفردوس للأشبال',
      sheikh: 'الشيخ عثمان الحافظ',
      studentsCount: 16,
      masteryRate: '96.8%',
      pagesThisWeek: 365,
    },
  ];

  return (
    <div className="space-y-8">
      {/* 1. Header with Title & Period Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <span>لوحة الإحصائيات والمؤشرات القرآنية</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-bayan-olive-100 text-bayan-olive-800 border border-bayan-olive-200">
              تحديث حي
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            ملخص دقيق لمؤشرات الحفظ، نسب الالتزام بالحضور، وأداء الحلقات وجلسات التسميع
          </p>
        </div>

        {/* Period Selector Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80 text-xs font-bold text-slate-600">
          <button
            onClick={() => setTimeRange('week')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              timeRange === 'week' ? 'bg-white text-bayan-olive-900 shadow-2xs font-extrabold' : 'hover:text-slate-900'
            }`}
          >
            هذا الأسبوع
          </button>
          <button
            onClick={() => setTimeRange('month')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              timeRange === 'month' ? 'bg-white text-bayan-olive-900 shadow-2xs font-extrabold' : 'hover:text-slate-900'
            }`}
          >
            هذا الشهر
          </button>
          <button
            onClick={() => setTimeRange('term')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              timeRange === 'term' ? 'bg-white text-bayan-olive-900 shadow-2xs font-extrabold' : 'hover:text-slate-900'
            }`}
          >
            الفصل الحالي
          </button>
        </div>
      </div>

      {/* 2. Top Primary 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1: Students */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">إجمالي طلاب المركز</span>
            <div className="w-9 h-9 rounded-xl bg-bayan-olive-50 text-bayan-olive-800 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-slate-900 font-sans tracking-tight">148</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
              <TrendingUp className="w-3 h-3" /> +8.5%
            </span>
          </div>
          <p className="text-xs text-slate-400 font-normal pt-2 border-t border-slate-50">
            نسبة الانتظام بالحلقات 95.8%
          </p>
        </div>

        {/* Card 2: Halaqat */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">الحلقات القرآنية النشطة</span>
            <div className="w-9 h-9 rounded-xl bg-bayan-gold-50 text-bayan-gold-700 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-slate-900 font-sans tracking-tight">12</span>
            <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
              100% انضباط
            </span>
          </div>
          <p className="text-xs text-slate-400 font-normal pt-2 border-t border-slate-50">
            4 حلقات عصر • 8 حلقات مغرب
          </p>
        </div>

        {/* Card 3: Recitations */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">جلسات التسميع المنجزة</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-slate-900 font-sans tracking-tight">318</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
              <TrendingUp className="w-3 h-3" /> +14.2%
            </span>
          </div>
          <p className="text-xs text-slate-400 font-normal pt-2 border-t border-slate-50">
            معدل 53 جلسة تسميع يومياً
          </p>
        </div>

        {/* Card 4: Mastery Rate */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">معدل الإتقان العام</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-bayan-olive-900 font-sans tracking-tight">96.2%</span>
            <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md">
              ممتاز
            </span>
          </div>
          <p className="text-xs text-slate-400 font-normal pt-2 border-t border-slate-50">
            انخفاض أخطاء التجويد بنسبة 18%
          </p>
        </div>
      </div>

      {/* 3. Main Analytics Grid: Weekly Chart & Memorization Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Weekly Chart (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-bayan-olive-800" />
                <span>حجم جلسات التسميع اليومية خلال الأسبوع</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                مقارنة عدد جلسات التسميع المنجزة لكل يوم من أيام الأسبوع القرآني
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-bayan-olive-800" />
                جلسات التسميع
              </span>
            </div>
          </div>

          {/* Bar Chart Visualization */}
          <div className="h-56 flex items-end justify-between gap-3 sm:gap-6 pt-6 px-2">
            {weeklyData.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                <span className="text-[11px] font-bold text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
                  {d.sessions}
                </span>
                <div className="w-full max-w-[42px] bg-slate-100 rounded-t-xl overflow-hidden h-full flex items-end">
                  <div
                    className="w-full bg-gradient-to-t from-bayan-olive-900 to-bayan-olive-700 rounded-t-xl group-hover:from-bayan-olive-800 group-hover:to-bayan-gold-500 transition-all duration-300"
                    style={{ height: d.height }}
                  />
                </div>
                <span className="text-xs font-bold text-slate-600 group-hover:text-bayan-olive-900 transition-colors">
                  {d.day}
                </span>
              </div>
            ))}
          </div>

          {/* Bottom Summary Bar */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <span>
              إجمالي الجلسات المنجزة هذا الأسبوع:{' '}
              <strong className="text-slate-900 font-extrabold">359 جلسة تسميع</strong>
            </span>
            <span className="text-emerald-700 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              أعلى كثافة تسميع: يوم الأربعاء (70 جلسة)
            </span>
          </div>
        </div>

        {/* Memorization Progress Breakdown (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-5">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-bayan-gold-600" />
              <span>توزيع مستويات الحفظ بالمصحف</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">تصنيف طلاب المركز حسب حجم المحفوظ</p>
          </div>

          {/* Multi-segment Progress Bar */}
          <div className="space-y-2">
            <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex">
              <div className="bg-bayan-gold-500 h-full" style={{ width: '10%' }} title="الخاتمون 10%" />
              <div className="bg-bayan-olive-800 h-full" style={{ width: '22%' }} title="20 جزء 22%" />
              <div className="bg-emerald-600 h-full" style={{ width: '30%' }} title="10 أجزاء 30%" />
              <div className="bg-slate-400 h-full" style={{ width: '38%' }} title="أجزاء عم وتبارك 38%" />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
              <span>المبتدئون (38%)</span>
              <span>الخاتمون (10%)</span>
            </div>
          </div>

          {/* Detailed Tiers */}
          <div className="space-y-3 pt-2">
            {memorizationTiers.map((tier, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs p-2 rounded-xl hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-2.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${tier.color} shrink-0`} />
                  <span className="font-bold text-slate-800">{tier.label}</span>
                </div>
                <div className="flex items-center gap-2 font-mono">
                  <span className="font-extrabold text-slate-900">{tier.count} طالب</span>
                  <span className="text-slate-400 text-[11px]">({tier.percent}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Top Performing Halaqat Table */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500" />
              <span>أعلى الحلقات القرآنية إتقاناً وإنجازاً هذا الأسبوع</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">ترتيب الحلقات بناءً على نسبة الإتقان والصفحات المتلوة</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-100 font-bold">
                <th className="pb-3 pr-2">الحلقة القرآنية</th>
                <th className="pb-3 px-3">الشيخ المحفّظ</th>
                <th className="pb-3 px-3">عدد الطلاب</th>
                <th className="pb-3 px-3">الصفحات المتلوة هذا الأسبوع</th>
                <th className="pb-3 pl-2 text-left">معدل الإتقان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {topHalaqat.map((h, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 pr-2 font-bold text-slate-900 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-[11px]">
                      {idx + 1}
                    </span>
                    <span>{h.name}</span>
                  </td>
                  <td className="py-3.5 px-3 font-medium text-slate-600">{h.sheikh}</td>
                  <td className="py-3.5 px-3 font-mono font-bold text-slate-700">{h.studentsCount} طلاب</td>
                  <td className="py-3.5 px-3 font-mono text-slate-600">{h.pagesThisWeek} صفحة</td>
                  <td className="py-3.5 pl-2 text-left">
                    <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full font-bold text-xs">
                      {h.masteryRate}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
