'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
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
  Users,
  ChevronLeft,
  Loader2,
} from 'lucide-react';
import { dashboardService } from '../services/dashboard.service';
import { DashboardStatsResponse } from '../types/dashboard.types';
import { useAuthSession } from '@/features/auth';
import { UserRole } from '@/shared';

export const DashboardStatsOverview: React.FC = () => {
  const { user } = useAuthSession();
  const isTeacher = user?.role === UserRole.TEACHER;
  const teacherHalaqahHref = isTeacher && user.halaqahId ? `/dashboard/halaqat/${user.halaqahId}` : '/dashboard/halaqat';

  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'term'>('week');
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    dashboardService
      .getStats()
      .then((data) => {
        if (isMounted && data) {
          setStats(data);
        }
      })
      .catch((err) => {
        console.error('Failed to load dashboard stats:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Weekly sessions data for bar chart
  const weeklyData = [
    { day: 'السبت', sessions: 54, attendance: 96, height: '78%' },
    { day: 'الأحد', sessions: 62, attendance: 98, height: '90%' },
    { day: 'الإثنين', sessions: 58, attendance: 94, height: '84%' },
    { day: 'الثلاثاء', sessions: 65, attendance: 97, height: '94%' },
    { day: 'الأربعاء', sessions: 70, attendance: 99, height: '100%' },
    { day: 'الخميس', sessions: 51, attendance: 92, height: '74%' },
  ];

  // Default fallback tiers if not loaded yet
  const defaultTiers = [
    { label: 'الخاتمون لكتاب الله كاملاً (30 جزءاً / إجازة)', count: 0, percent: 0, color: 'bg-bayan-gold' },
    { label: 'مرحلة 20 إلى 29 جزءاً', count: 0, percent: 0, color: 'bg-bayan-olive' },
    { label: 'مرحلة 10 إلى 19 جزءاً', count: 0, percent: 0, color: 'bg-emerald-600' },
    { label: 'مرحلة التأسيس وقصار السور (أقل من 10 أجزاء)', count: 0, percent: 0, color: 'bg-slate-400' },
  ];

  const memorizationTiers = stats?.memorizationTiers?.length
    ? stats.memorizationTiers
    : defaultTiers;

  const topHalaqat = stats?.topHalaqat || [];

  return (
    <div className="space-y-8">
      {/* 1. Header with Title & Period Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <span>{isTeacher ? 'لوحة مؤشرات ومتابعة حلقتي' : 'لوحة الإحصائيات والمؤشرات القرآنية'}</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-bayan-olive-100 text-bayan-olive-800 border border-bayan-olive-200 inline-flex items-center gap-1.5">
              {isLoading && <Loader2 className="w-3 h-3 animate-spin" />}
              <span>تحديث حي</span>
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isTeacher
              ? `ملخص دقيق ومترابط لمؤشرات إنجاز طلابك، الحضور، وتوزيع الحفظ في ${user?.halaqahName || 'حلقتك القرآنية'}`
              : 'ملخص دقيق ومترابط لمؤشرات الحفظ، سعة الحلقات، وشؤون الطلاب في مجمع البيان القرآني'}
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
        <Link
          href="/dashboard/students"
          className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3 hover:border-bayan-olive/40 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 group-hover:text-bayan-olive transition-colors">
              {isTeacher ? 'طلاب حلقتي' : 'إجمالي طلاب المركز'}
            </span>
            <div className="w-9 h-9 rounded-xl bg-bayan-olive-50 text-bayan-olive-800 flex items-center justify-center group-hover:bg-bayan-olive group-hover:text-white transition-colors">
              <GraduationCap className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
              {stats?.overview?.totalStudents ?? 0}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
              {stats?.overview?.activeStudents ?? 0} منتظم
            </span>
          </div>
          <p className="text-xs text-slate-400 font-normal pt-2 border-t border-slate-50 flex items-center justify-between">
            <span>{isTeacher ? 'جميع الطلاب في حلقتك' : `${stats?.overview?.totalEnrolledInHalaqat ?? 0} مسكن في الحلقات`}</span>
            <ChevronLeft className="w-3.5 h-3.5 text-slate-300 group-hover:text-bayan-olive transition-transform group-hover:-translate-x-0.5" />
          </p>
        </Link>

        {/* Card 2: Halaqat */}
        <Link
          href={teacherHalaqahHref}
          className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3 hover:border-bayan-gold/50 transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 group-hover:text-bayan-gold-700 transition-colors">
              {isTeacher ? 'حلقتي القرآنية' : 'الحلقات القرآنية النشطة'}
            </span>
            <div className="w-9 h-9 rounded-xl bg-bayan-gold-50 text-bayan-gold-700 flex items-center justify-center group-hover:bg-bayan-gold group-hover:text-white transition-colors">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
              {isTeacher ? 1 : (stats?.overview?.activeHalaqat ?? 0)}
            </span>
            <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
              سعة {stats?.overview?.totalCapacity ?? 0} مقعداً
            </span>
          </div>
          <p className="text-xs text-slate-400 font-normal pt-2 border-t border-slate-50 flex items-center justify-between">
            <span>{isTeacher ? (user?.halaqahName || 'عرض ملف الحلقة') : `إجمالي الحلقات: ${stats?.overview?.totalHalaqat ?? 0}`}</span>
            <ChevronLeft className="w-3.5 h-3.5 text-slate-300 group-hover:text-bayan-gold-700 transition-transform group-hover:-translate-x-0.5" />
          </p>
        </Link>

        {/* Card 3: Recitations for teacher OR Teachers for admin */}
        {isTeacher ? (
          <Link
            href="/dashboard/recitations"
            className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3 hover:border-emerald-300 transition-all group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 group-hover:text-emerald-700 transition-colors">
                جلسات التسميع الموثقة
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <BookOpen className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
                {stats?.overview?.recitationsCount ?? 0}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                جلسة معتمدة
              </span>
            </div>
            <p className="text-xs text-slate-400 font-normal pt-2 border-t border-slate-50 flex items-center justify-between">
              <span>سجل التسميع اليومي وتصنيف الأخطاء</span>
              <ChevronLeft className="w-3.5 h-3.5 text-slate-300 group-hover:text-emerald-700 transition-transform group-hover:-translate-x-0.5" />
            </p>
          </Link>
        ) : (
          <Link
            href="/dashboard/users"
            className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3 hover:border-emerald-300 transition-all group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 group-hover:text-emerald-700 transition-colors">
                المشايخ والمحفظون
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
                {stats?.overview?.totalTeachers ?? 0}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                {stats?.overview?.availableTeachers ?? 0} متاح للإسناد
              </span>
            </div>
            <p className="text-xs text-slate-400 font-normal pt-2 border-t border-slate-50 flex items-center justify-between">
              <span>
                {Math.max(
                  0,
                  (stats?.overview?.totalTeachers || 0) - (stats?.overview?.availableTeachers || 0)
                )}{' '}
                مفرغ لحلقة قائمة
              </span>
              <ChevronLeft className="w-3.5 h-3.5 text-slate-300 group-hover:text-emerald-700 transition-transform group-hover:-translate-x-0.5" />
            </p>
          </Link>
        )}

        {/* Card 4: Occupancy Rate */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">
              {isTeacher ? 'نسبة إشغال حلقتي' : 'نسبة إشغال المقاعد'}
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-bayan-olive-900 font-sans tracking-tight">
              {stats?.overview?.occupancyRate ?? 0}%
            </span>
            <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md">
              {(stats?.overview?.occupancyRate || 0) > 80 ? 'إشغال مرتفع' : 'استيعاب متاح'}
            </span>
          </div>
          <p className="text-xs text-slate-400 font-normal pt-2 border-t border-slate-50">
            {stats?.overview?.totalEnrolledInHalaqat ?? 0} من أصل {stats?.overview?.totalCapacity ?? 0} مقعد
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
              <Link
                href="/dashboard/recitations"
                className="inline-flex items-center gap-1 text-xs font-bold text-bayan-olive hover:text-bayan-olive-900 transition-colors"
              >
                <span>سجل التسميع الكامل</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </Link>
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
            <p className="text-xs text-slate-400 mt-0.5">تصنيف طلاب المركز الفعليين حسب المحفوظ</p>
          </div>

          {/* Multi-segment Progress Bar */}
          <div className="space-y-2">
            <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex">
              {memorizationTiers.map((tier, idx) => (
                <div
                  key={idx}
                  className={`${tier.color} h-full transition-all`}
                  style={{ width: `${Math.max(tier.percent, tier.count > 0 ? 5 : 0)}%` }}
                  title={`${tier.label}: ${tier.count} طالب (${tier.percent}%)`}
                />
              ))}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
              <span>التأسيس وقصار السور</span>
              <span>الخاتمون والمجازون</span>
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
              <span>{isTeacher ? 'بيانات حلقتي القرآنية ومعدل الإشغال' : 'الحلقات القرآنية ومعدلات الإشغال'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isTeacher ? 'بيانات وإحصائيات الحلقة المسندة إليك وسعتها' : 'الحلقات النشطة وسعتها الطلابية والشيخ المشرف'}
            </p>
          </div>
          <Link
            href={teacherHalaqahHref}
            className="inline-flex items-center gap-1 text-xs font-bold text-bayan-olive hover:text-bayan-olive-900 transition-colors"
          >
            <span>{isTeacher ? 'عرض ملف حلقتي كاملاً' : 'إدارة الحلقات بالكامل'}</span>
            <ChevronLeft className="w-4 h-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-100 font-bold">
                <th className="pb-3 pr-2">الحلقة القرآنية</th>
                <th className="pb-3 px-3">الشيخ المحفّظ</th>
                <th className="pb-3 px-3">الطلاب المقيدون</th>
                <th className="pb-3 px-3">الطاقة الاستيعابية</th>
                <th className="pb-3 pl-2 text-left">نسبة الإشغال</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {topHalaqat.length > 0 ? (
                topHalaqat.map((h, idx) => (
                  <tr key={h.id || idx} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pr-2 font-bold text-slate-900 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-[11px]">
                        {idx + 1}
                      </span>
                      <Link
                        href={`/dashboard/halaqat/${h.id}`}
                        className="hover:text-bayan-olive transition-colors underline decoration-dotted"
                      >
                        {h.name}
                      </Link>
                    </td>
                    <td className="py-3.5 px-3 font-medium text-slate-600">{h.sheikh}</td>
                    <td className="py-3.5 px-3 font-mono font-bold text-slate-700">
                      {h.studentsCount} طلاب
                    </td>
                    <td className="py-3.5 px-3 font-mono text-slate-600">{h.capacity} مقعداً</td>
                    <td className="py-3.5 pl-2 text-left">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-xs ${
                          h.occupancyRate >= 80
                            ? 'text-amber-800 bg-amber-50'
                            : 'text-emerald-700 bg-emerald-50'
                        }`}
                      >
                        {h.occupancyRate}% إشغال
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    لا توجد بيانات حلقات حالياً
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
