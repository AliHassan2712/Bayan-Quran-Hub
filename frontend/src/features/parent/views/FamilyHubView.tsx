'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Users,
  BookOpen,
  CalendarCheck,
  RotateCw,
  HeartHandshake,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { EnrichedChild } from '../types/parent.types';
import { parentService } from '../services/parent.service';
import { ChildOverviewCard } from '../components/ChildOverviewCard';

export const FamilyHubView: React.FC = () => {
  const [children, setChildren] = useState<EnrichedChild[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadChildren = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    setError(null);

    try {
      const data = await parentService.getChildren();
      setChildren(data);
    } catch (err: any) {
      setError(err?.message || 'فشل في استرجاع بيانات الأبناء');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadChildren();
  }, [loadChildren]);

  // Aggregate stats across all children
  const totalChildren = children.length;
  const totalAjzaMemorized = children.reduce(
    (acc, c) => acc + (c.memorizedJuzCount || 0),
    0
  );
  const overallAvgAttendance =
    totalChildren > 0
      ? Math.round(
          children.reduce(
            (acc, c) => acc + (c.attendanceMetrics?.attendanceRate || 0),
            0
          ) / totalChildren
        )
      : 100;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="bg-linear-to-l from-[#163826] via-[#1C4B33] to-[#255C3E] text-white rounded-3xl p-6 sm:p-8 shadow-md relative overflow-hidden">
        {/* Background Decorative Pattern */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#C28E5C]/15 rounded-full blur-2xl -ml-16 -mb-16 pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 text-[#F5DEB3] text-xs font-bold mb-3 border border-[#C28E5C]/35 shadow-2xs">
              <HeartHandshake className="w-3.5 h-3.5 text-[#C28E5C]" />
              <span>ميثاق الشراكة بين الأسرة والمركز القرآني</span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white">
              بوابة العائلة ومتابعة الأبناء
            </h1>
            <p className="text-xs sm:text-sm text-white font-medium mt-2 max-w-2xl leading-relaxed">
              تابع إنجاز أبنائك اليومي في الحفظ والتسميع، واطلع على خططهم الأسبوعية الذكية، مع إمكانية التبديل السريع لواجهة الطالب بضغطة زر واحدة.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadChildren(true)}
            disabled={loading || refreshing}
            className="self-start sm:self-auto flex items-center gap-2 px-4 py-2.5 bg-white/20 hover:bg-white/25 active:scale-98 text-white rounded-2xl text-xs font-bold backdrop-blur-xs transition-all border border-white/30 cursor-pointer disabled:opacity-50"
          >
            <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>تحديث البيانات</span>
          </button>
        </div>

        {/* Global Summary Stats Bar */}
        <div className="relative z-10 grid grid-cols-3 gap-3 sm:gap-4 mt-6 pt-6 border-t border-white/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <div className="text-lg sm:text-2xl font-black font-mono text-white">
                {totalChildren}
              </div>
              <div className="text-xs text-white font-bold">
                الأبناء المسجلين
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C28E5C]/35 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-[#F5DEB3]" />
            </div>
            <div>
              <div className="text-lg sm:text-2xl font-black font-mono text-[#F5DEB3]">
                {totalAjzaMemorized}
              </div>
              <div className="text-xs text-white font-bold">
                إجمالي الأجزاء المحفوظة
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <CalendarCheck className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <div className="text-lg sm:text-2xl font-black font-mono text-white">
                {overallAvgAttendance}%
              </div>
              <div className="text-xs text-white font-bold">
                متوسط التزام الحضور
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <div className="text-xs font-semibold">{error}</div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-stone-200/80">
          <Loader2 className="w-8 h-8 text-[#1C4B33] animate-spin mb-3" />
          <p className="text-sm font-bold text-stone-700">جاري تحميل بطاقات الأبناء...</p>
        </div>
      ) : children.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center py-16 px-4 bg-white rounded-3xl border border-dashed border-stone-200 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#FAF7F2] border border-[#C28E5C]/30 flex items-center justify-center text-3xl mb-3">
            👨‍👩‍👧‍👦
          </div>
          <h3 className="text-base font-black text-stone-800 mb-1">
            لا يوجد أبناء مسجلون مرتبطون بحسابك حالياً
          </h3>
          <p className="text-xs text-stone-500 max-w-md leading-relaxed">
            إذا كان لديك أبناء مسجلون في حلقات المركز القرآني، يرجى مراجعة إدارة التسجيل لربط حساباتهم برقم هاتفك أو حساب ولي الأمر.
          </p>
        </div>
      ) : (
        /* Children Cards List */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-[#1C4B33]">
              بطاقات المتابعة الأكاديمية للأبناء ({children.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5">
            {children.map((child) => (
              <ChildOverviewCard
                key={child.id}
                child={child}
                onRefresh={() => loadChildren(true)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
