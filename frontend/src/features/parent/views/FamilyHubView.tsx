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
  Sparkles,
  ShieldCheck,
  GraduationCap,
  Award,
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
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 1. Elevated Parent Hero Header Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#0E291C] via-[#163E2B] to-[#1C4B33] text-white p-6 sm:p-8 lg:p-10 shadow-lg border border-emerald-900/40">
        {/* Soft Ambient Glows & Islamic Architectural Accents */}
        <div className="absolute top-0 right-0 w-[420px] h-[420px] bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mr-24 -mt-24" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-400/10 rounded-full blur-2xl pointer-events-none -ml-20 -mb-20" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-amber-200 text-xs font-bold border border-amber-400/25 shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
              <span>بوابة العائلة القرآنية • شراكة البيت والمسجد</span>
            </div>
            
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white leading-tight">
              متابعة حصاد الأبناء في كتاب الله 🌿
            </h1>
            
            <p className="text-xs sm:text-sm text-emerald-100/90 font-medium leading-relaxed">
              «خير ما يورث الوالد ولده القرآن». تابعي وتابع يومياً مسيرة أبنائك في الحفظ والتسميع، واطلع على تقييمات الشيوخ وخططهم الأسبوعية بكل يسر واطمئنان.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => loadChildren(true)}
              disabled={loading || refreshing}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white/15 hover:bg-white/25 active:scale-95 text-white rounded-2xl text-xs sm:text-sm font-bold backdrop-blur-md transition-all border border-white/20 shadow-xs cursor-pointer disabled:opacity-50"
              title="تحديث فوري لبيانات الأبناء"
            >
              <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-amber-300' : ''}`} />
              <span>{refreshing ? 'جاري التحديث...' : 'تحديث البيانات'}</span>
            </button>
          </div>
        </div>

        {/* Aggregate Family Stats Cards */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6">
          {/* Stat 1: Total Enrolled Children */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 flex items-center gap-4 transition-all hover:bg-white/15">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black font-sans text-white tracking-tight">
                {totalChildren}
              </div>
              <div className="text-xs font-bold text-emerald-200/90 mt-0.5">
                الأبناء المسجلين بالحلقات
              </div>
            </div>
          </div>

          {/* Stat 2: Total Ajza Memorized */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 flex items-center gap-4 transition-all hover:bg-white/15">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-300 border border-amber-400/30 flex items-center justify-center shrink-0">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black font-sans text-amber-200 tracking-tight">
                {totalAjzaMemorized}
              </div>
              <div className="text-xs font-bold text-amber-100/90 mt-0.5">
                إجمالي الأجزاء المحفوظة للأسرة
              </div>
            </div>
          </div>

          {/* Stat 3: Average Attendance Rate */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 flex items-center gap-4 transition-all hover:bg-white/15">
            <div className="w-12 h-12 rounded-2xl bg-teal-500/20 text-teal-300 border border-teal-400/30 flex items-center justify-center shrink-0">
              <CalendarCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black font-sans text-white tracking-tight">
                {overallAvgAttendance}%
              </div>
              <div className="text-xs font-bold text-teal-200/90 mt-0.5">
                معدل المواظبة والالتزام العام
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Error Message Alert */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <div className="text-xs font-bold">{error}</div>
        </div>
      )}

      {/* 3. Main Content: Children Cards */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-3xl border border-slate-200/80 shadow-2xs">
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-800">
              <Loader2 className="w-7 h-7 animate-spin text-emerald-700" />
            </div>
          </div>
          <p className="text-base font-bold text-slate-800 mt-4">
            جاري جلب السجلات الأكاديمية لأبنائك...
          </p>
          <span className="text-xs text-slate-400 mt-1">نسأل الله لهم التوفيق والبركة في حفظ كتابه</span>
        </div>
      ) : children.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center py-20 px-4 bg-white rounded-3xl border border-dashed border-slate-300 text-center shadow-2xs">
          <div className="w-20 h-20 rounded-3xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-4xl mb-4 shadow-xs">
            👨‍👩‍👧‍👦
          </div>
          <h3 className="text-lg font-black text-slate-900 mb-2">
            لا يوجد أبناء مسجلون مرتبطون بحسابك حالياً
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md leading-relaxed mb-5">
            إذا كان أبناؤك مسجلين في المركز، يرجى تزويد إدارة التسجيل وشؤون الطلاب برقم هاتفك لربط ملفاتهم الأكاديمية بحسابك تلقائياً.
          </p>
          <div className="inline-flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-xl bg-slate-100 text-slate-700 border border-slate-200">
            <HeartHandshake className="w-4 h-4 text-emerald-600" />
            <span>نحن في خدمتكم ويسرنا تواصلكم مع إدارة المركز</span>
          </div>
        </div>
      ) : (
        /* Children Cards List */
        <div className="space-y-5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-emerald-700" />
              <span>بطاقات المتابعة الأكاديمية للأبناء</span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                {children.length}
              </span>
            </h2>
            <span className="text-xs text-slate-500 font-medium hidden sm:inline">
              اضغط على بطاقة أي ابن لمشاهدة تفاصيل خطته ومستواه
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6">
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
