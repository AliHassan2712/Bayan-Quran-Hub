'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  BookOpen,
  Sparkles,
  TrendingUp,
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

  // بيانات الجلسات الأسبوعية للرسم البياني الشريطي
  const weeklyData = [
    { day: 'السبت', sessions: 54, attendance: 96, height: '78%' },
    { day: 'الأحد', sessions: 62, attendance: 98, height: '90%' },
    { day: 'الإثنين', sessions: 58, attendance: 94, height: '84%' },
    { day: 'الثلاثاء', sessions: 65, attendance: 97, height: '94%' },
    { day: 'الأربعاء', sessions: 70, attendance: 99, height: '100%' },
    { day: 'الخميس', sessions: 51, attendance: 92, height: '74%' },
  ];

  // المستويات الافتراضية الاحتياطية في حال عدم التحميل بعد
  const defaultTiers = [
    { label: 'الخاتمون لكتاب الله كاملاً (30 جزءاً / إجازة)', count: 0, percent: 0, color: 'bg-[#C28E5C]' },
    { label: 'مرحلة 20 إلى 29 جزءاً', count: 0, percent: 0, color: 'bg-[#1C4B33]' },
    { label: 'مرحلة 10 إلى 19 جزءاً', count: 0, percent: 0, color: 'bg-[#4D7D64]' },
    { label: 'مرحلة التأسيس وقصار السور (أقل من 10 أجزاء)', count: 0, percent: 0, color: 'bg-stone-300' },
  ];

  const memorizationTiers = stats?.memorizationTiers?.length
    ? stats.memorizationTiers
    : defaultTiers;

  const topHalaqat = stats?.topHalaqat || [];

  return (
    <div className="space-y-8">
      {/* 1. الترويسة مع العنوان ومُرشّح الفترة الزمنية */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-stone-200/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight flex items-center gap-2.5">
            <span>{isTeacher ? 'لوحة مؤشرات حلقتي' : 'لوحة الإحصائيات والمؤشرات القرآنية'}</span>
            <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-600 border border-stone-200/70 inline-flex items-center gap-1.5">
              {isLoading ? <Loader2 className="w-3 h-3 animate-spin text-[#1C4B33]" /> : <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
              <span>تحديث حي</span>
            </span>
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            {isTeacher
              ? `ملخص دقيق لإنجاز طلابك، الحضور، وتوزيع الحفظ في ${user?.halaqahName || 'حلقتك القرآنية'}`
              : 'ملخص دقيق لمؤشرات الحفظ، سعة الحلقات، وشؤون الطلاب في مجمع البيان القرآني'}
          </p>
        </div>

        {/* تبويبات اختيار الفترة الزمنية */}
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-stone-100/80 border border-stone-200/60 text-xs font-semibold text-stone-600">
          <button
            onClick={() => setTimeRange('week')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer active:scale-95 ${
              timeRange === 'week' ? 'bg-white text-stone-900 shadow-xs font-bold border border-stone-200/50' : 'hover:text-stone-900'
            }`}
          >
            هذا الأسبوع
          </button>
          <button
            onClick={() => setTimeRange('month')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer active:scale-95 ${
              timeRange === 'month' ? 'bg-white text-stone-900 shadow-xs font-bold border border-stone-200/50' : 'hover:text-stone-900'
            }`}
          >
            هذا الشهر
          </button>
          <button
            onClick={() => setTimeRange('term')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer active:scale-95 ${
              timeRange === 'term' ? 'bg-white text-stone-900 shadow-xs font-bold border border-stone-200/50' : 'hover:text-stone-900'
            }`}
          >
            الفصل الحالي
          </button>
        </div>
      </div>

      {/* 2. بطاقات مؤشرات الأداء الرئيسية الأربع في الأعلى */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* البطاقة 1: الطلاب */}
        <Link
          href="/dashboard/students"
          className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs space-y-3 hover:border-stone-300 transition-all group active:scale-[0.99]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500 group-hover:text-stone-900 transition-colors">
              {isTeacher ? 'طلاب حلقتي' : 'إجمالي طلاب المركز'}
            </span>
            <div className="w-8 h-8 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center group-hover:bg-[#1C4B33] group-hover:text-white transition-colors">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold text-stone-900 font-mono tracking-tight">
              {stats?.overview?.totalStudents ?? 0}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
              {stats?.overview?.activeStudents ?? 0} منتظم
            </span>
          </div>
          <p className="text-xs text-stone-400 font-normal pt-2 border-t border-stone-100 flex items-center justify-between">
            <span>{isTeacher ? 'جميع الطلاب في حلقتك' : `${stats?.overview?.totalEnrolledInHalaqat ?? 0} مسكن في الحلقات`}</span>
            <ChevronLeft className="w-3.5 h-3.5 text-stone-300 group-hover:text-stone-700 transition-transform group-hover:-translate-x-0.5" />
          </p>
        </Link>

        {/* البطاقة 2: الحلقات */}
        <Link
          href={teacherHalaqahHref}
          className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs space-y-3 hover:border-stone-300 transition-all group active:scale-[0.99]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500 group-hover:text-stone-900 transition-colors">
              {isTeacher ? 'حلقتي القرآنية' : 'الحلقات القرآنية النشطة'}
            </span>
            <div className="w-8 h-8 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center group-hover:bg-[#C28E5C] group-hover:text-white transition-colors">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold text-stone-900 font-mono tracking-tight">
              {isTeacher ? 1 : (stats?.overview?.activeHalaqat ?? 0)}
            </span>
            <span className="text-[11px] font-medium text-stone-600 bg-stone-100 px-2 py-0.5 rounded-full border border-stone-200/60">
              سعة {stats?.overview?.totalCapacity ?? 0} مقعداً
            </span>
          </div>
          <p className="text-xs text-stone-400 font-normal pt-2 border-t border-stone-100 flex items-center justify-between">
            <span>{isTeacher ? (user?.halaqahName || 'عرض ملف الحلقة') : `إجمالي الحلقات: ${stats?.overview?.totalHalaqat ?? 0}`}</span>
            <ChevronLeft className="w-3.5 h-3.5 text-stone-300 group-hover:text-stone-700 transition-transform group-hover:-translate-x-0.5" />
          </p>
        </Link>

        {/* البطاقة 3: جلسات التسميع للمعلم أو المعلمين للمدير */}
        {isTeacher ? (
          <Link
            href="/dashboard/recitations"
            className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs space-y-3 hover:border-stone-300 transition-all group active:scale-[0.99]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500 group-hover:text-stone-900 transition-colors">
                جلسات التسميع الموثقة
              </span>
              <div className="w-8 h-8 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center group-hover:bg-[#1C4B33] group-hover:text-white transition-colors">
                <BookOpen className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-bold text-stone-900 font-mono tracking-tight">
                {stats?.overview?.recitationsCount ?? 0}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                جلسة معتمدة
              </span>
            </div>
            <p className="text-xs text-stone-400 font-normal pt-2 border-t border-stone-100 flex items-center justify-between">
              <span>سجل التسميع وتصنيف الأخطاء</span>
              <ChevronLeft className="w-3.5 h-3.5 text-stone-300 group-hover:text-stone-700 transition-transform group-hover:-translate-x-0.5" />
            </p>
          </Link>
        ) : (
          <Link
            href="/dashboard/users"
            className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs space-y-3 hover:border-stone-300 transition-all group active:scale-[0.99]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500 group-hover:text-stone-900 transition-colors">
                المشايخ والمحفظون
              </span>
              <div className="w-8 h-8 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center group-hover:bg-[#1C4B33] group-hover:text-white transition-colors">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-bold text-stone-900 font-mono tracking-tight">
                {stats?.overview?.totalTeachers ?? 0}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 bg-stone-100 px-2 py-0.5 rounded-full border border-stone-200/60">
                {stats?.overview?.availableTeachers ?? 0} متاح للإسناد
              </span>
            </div>
            <p className="text-xs text-stone-400 font-normal pt-2 border-t border-stone-100 flex items-center justify-between">
              <span>
                {Math.max(
                  0,
                  (stats?.overview?.totalTeachers || 0) - (stats?.overview?.availableTeachers || 0)
                )}{' '}
                مفرغ لحلقة قائمة
              </span>
              <ChevronLeft className="w-3.5 h-3.5 text-stone-300 group-hover:text-stone-700 transition-transform group-hover:-translate-x-0.5" />
            </p>
          </Link>
        )}

        {/* البطاقة 4: نسبة الإشغال */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {isTeacher ? 'نسبة إشغال حلقتي' : 'نسبة إشغال المقاعد'}
            </span>
            <div className="w-8 h-8 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#C28E5C]" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold text-stone-900 font-mono tracking-tight">
              {stats?.overview?.occupancyRate ?? 0}%
            </span>
            <span className="text-[11px] font-medium text-[#875A34] bg-stone-100 px-2 py-0.5 rounded-full border border-stone-200/60">
              {(stats?.overview?.occupancyRate || 0) > 80 ? 'إشغال مرتفع' : 'استيعاب متاح'}
            </span>
          </div>
          <p className="text-xs text-stone-400 font-normal pt-2 border-t border-stone-100">
            {stats?.overview?.totalEnrolledInHalaqat ?? 0} من أصل {stats?.overview?.totalCapacity ?? 0} مقعد
          </p>
        </div>
      </div>

      {/* 3. شبكة التحليلات الرئيسية: الرسم البياني الأسبوعي وتوزيع الحفظ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* الرسم البياني الأسبوعي (8 أعمدة) */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-4 border-b border-stone-100">
            <div>
              <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#1C4B33]" />
                <span>جلسات التسميع اليومية خلال الأسبوع</span>
              </h2>
              <p className="text-xs text-stone-400 mt-0.5">
                مقارنة عدد جلسات التسميع المنجزة لكل يوم من أيام الأسبوع القرآني
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-stone-500">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#1C4B33]" />
                جلسات التسميع
              </span>
              <Link
                href="/dashboard/recitations"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1C4B33] hover:underline transition-colors"
              >
                <span>سجل التسميع الكامل</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* عرض الرسم البياني الشريطي */}
          <div className="h-52 flex items-end justify-between gap-3 sm:gap-6 pt-6 px-2">
            {weeklyData.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                <span className="text-[11px] font-mono font-semibold text-stone-600 opacity-0 group-hover:opacity-100 transition-opacity">
                  {d.sessions}
                </span>
                <div className="w-full max-w-[40px] bg-stone-100 rounded-t-xl overflow-hidden h-full flex items-end">
                  <div
                    className="w-full bg-[#1C4B33] rounded-t-xl group-hover:bg-[#2C4E3E] transition-all duration-200"
                    style={{ height: d.height }}
                  />
                </div>
                <span className="text-xs font-medium text-stone-600 group-hover:text-stone-900 transition-colors">
                  {d.day}
                </span>
              </div>
            ))}
          </div>

          {/* شريط الملخص السفلي */}
          <div className="p-3.5 rounded-xl bg-stone-50/70 border border-stone-200/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-600">
            <span>
              إجمالي الجلسات المنجزة هذا الأسبوع:{' '}
              <strong className="text-stone-900 font-bold">359 جلسة تسميع</strong>
            </span>
            <span className="text-emerald-700 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              أعلى كثافة تسميع: يوم الأربعاء (70 جلسة)
            </span>
          </div>
        </div>

        {/* تفصيل تقدم الحفظ (4 أعمدة) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs space-y-5">
          <div className="pb-3 border-b border-stone-100">
            <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-[#C28E5C]" />
              <span>توزيع مستويات الحفظ بالمصحف</span>
            </h2>
            <p className="text-xs text-stone-400 mt-0.5">تصنيف طلاب المركز الفعليين حسب المحفوظ</p>
          </div>

          {/* شريط التقدم متعدد الأجزاء */}
          <div className="space-y-2">
            <div className="h-2 w-full bg-stone-100 rounded-full overflow-hidden flex">
              {memorizationTiers.map((tier, idx) => (
                <div
                  key={idx}
                  className={`${tier.color} h-full transition-all`}
                  style={{ width: `${Math.max(tier.percent, tier.count > 0 ? 5 : 0)}%` }}
                  title={`${tier.label}: ${tier.count} طالب (${tier.percent}%)`}
                />
              ))}
            </div>
            <div className="flex items-center justify-between text-[11px] text-stone-400 font-normal">
              <span>التأسيس وقصار السور</span>
              <span>الخاتمون والمجازون</span>
            </div>
          </div>

          {/* المستويات التفصيلية */}
          <div className="space-y-2 pt-1">
            {memorizationTiers.map((tier, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs p-2 rounded-xl hover:bg-stone-50/70 transition-colors">
                <div className="flex items-center gap-2.5">
                  <span className={`w-2 h-2 rounded-full ${tier.color} shrink-0`} />
                  <span className="font-medium text-stone-800">{tier.label}</span>
                </div>
                <div className="flex items-center gap-1.5 font-mono">
                  <span className="font-bold text-stone-900">{tier.count}</span>
                  <span className="text-stone-400 text-[11px]">({tier.percent}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. جدول الحلقات الأعلى أداءً */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#C28E5C]" />
              <span>{isTeacher ? 'بيانات حلقتي القرآنية ومعدل الإشغال' : 'الحلقات القرآنية ومعدلات الإشغال'}</span>
            </h2>
            <p className="text-xs text-stone-400 mt-0.5">
              {isTeacher ? 'بيانات وإحصائيات الحلقة المسندة إليك وسعتها' : 'الحلقات النشطة وسعتها الطلابية والشيخ المشرف'}
            </p>
          </div>
          <Link
            href={teacherHalaqahHref}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1C4B33] hover:underline transition-colors"
          >
            <span>{isTeacher ? 'عرض ملف حلقتي كاملاً' : 'إدارة الحلقات بالكامل'}</span>
            <ChevronLeft className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="text-stone-400 border-b border-stone-100 font-semibold">
                <th className="pb-3 pr-2">الحلقة القرآنية</th>
                <th className="pb-3 px-3">الشيخ المحفّظ</th>
                <th className="pb-3 px-3">الطلاب المقيدون</th>
                <th className="pb-3 px-3">الطاقة الاستيعابية</th>
                <th className="pb-3 pl-2 text-left">نسبة الإشغال</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-stone-700">
              {topHalaqat.length > 0 ? (
                topHalaqat.map((h, idx) => (
                  <tr key={h.id || idx} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-3.5 pr-2 font-bold text-stone-900 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-md bg-stone-100 text-stone-600 flex items-center justify-center font-bold text-[11px]">
                        {idx + 1}
                      </span>
                      <Link
                        href={`/dashboard/halaqat/${h.id}`}
                        className="hover:text-[#1C4B33] transition-colors underline decoration-stone-300"
                      >
                        {h.name}
                      </Link>
                    </td>
                    <td className="py-3.5 px-3 font-normal text-stone-600">{h.sheikh}</td>
                    <td className="py-3.5 px-3 font-mono font-semibold text-stone-800">
                      {h.studentsCount} طلاب
                    </td>
                    <td className="py-3.5 px-3 font-mono text-stone-500">{h.capacity} مقعداً</td>
                    <td className="py-3.5 pl-2 text-left">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-medium text-xs ${
                          h.occupancyRate >= 80
                            ? 'text-[#875A34] bg-stone-100 border border-stone-200/60'
                            : 'text-emerald-800 bg-emerald-50 border border-emerald-200/60'
                        }`}
                      >
                        {h.occupancyRate}% إشغال
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-stone-400">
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
