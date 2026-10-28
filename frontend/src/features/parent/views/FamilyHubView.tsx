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
  Star,
  CheckCircle2,
} from 'lucide-react';
import { EnrichedChild } from '../types/parent.types';
import { parentService } from '../services/parent.service';
import { ChildOverviewCard } from '../components/ChildOverviewCard';

export const FamilyHubView: React.FC = () => {
  const [children, setChildren] = useState<EnrichedChild[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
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
      if (data.length > 0) {
        setSelectedChildId((prev) => {
          if (prev && data.some((c) => c.id === prev)) return prev;
          return data[0].id;
        });
      }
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

  const activeChild = children.find((c) => c.id === selectedChildId) || children[0];

  return (
    <div className="space-y-6 animate-in fade-in duration-300 [direction:rtl]">
      {/* 1. Elevated Parent Hero Header Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-[#1C4B33] text-white p-6 sm:p-8 lg:p-10 shadow-xs border border-[#143725]">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#C28E5C] text-xs font-semibold border border-white/10">
              <Sparkles className="w-3.5 h-3.5 text-[#C28E5C]" />
              <span>بوابة العائلة القرآنية • شراكة البيت والمسجد</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
              متابعة حصاد الأبناء في كتاب الله
            </h1>

            <p className="text-xs sm:text-sm text-stone-200/90 font-normal leading-relaxed">
              «خير ما يورث الوالد ولده القرآن». تابعي وتابع يومياً مسيرة أبنائك في الحفظ والتسميع، واطلع على تقييمات الشيوخ وخططهم الأسبوعية بكل يسر واطمئنان.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => loadChildren(true)}
              disabled={loading || refreshing}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all border border-white/15 cursor-pointer disabled:opacity-50"
              title="تحديث فوري لبيانات الأبناء"
            >
              <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-[#C28E5C]' : ''}`} />
              <span>{refreshing ? 'جاري التحديث...' : 'تحديث البيانات'}</span>
            </button>
          </div>
        </div>

        {/* Aggregate Family Stats Cards */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6">
          {/* Stat 1: Total Enrolled Children */}
          <div className="bg-white/10 rounded-2xl p-4 border border-white/10 flex items-center gap-4 transition-all hover:bg-white/15">
            <div className="w-11 h-11 rounded-xl bg-white/10 text-white flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-[#C28E5C]" />
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-white tracking-tight">
                {totalChildren}
              </div>
              <div className="text-xs font-medium text-stone-200 mt-0.5">
                الأبناء المسجلين بالحلقات
              </div>
            </div>
          </div>

          {/* Stat 2: Total Ajza Memorized */}
          <div className="bg-white/10 rounded-2xl p-4 border border-white/10 flex items-center gap-4 transition-all hover:bg-white/15">
            <div className="w-11 h-11 rounded-xl bg-white/10 text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-[#C28E5C]" />
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-[#C28E5C] tracking-tight">
                {totalAjzaMemorized}
              </div>
              <div className="text-xs font-medium text-stone-200 mt-0.5">
                إجمالي الأجزاء المحفوظة للأسرة
              </div>
            </div>
          </div>

          {/* Stat 3: Average Attendance Rate */}
          <div className="bg-white/10 rounded-2xl p-4 border border-white/10 flex items-center gap-4 transition-all hover:bg-white/15">
            <div className="w-11 h-11 rounded-xl bg-white/10 text-white flex items-center justify-center shrink-0">
              <CalendarCheck className="w-5 h-5 text-[#C28E5C]" />
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-white tracking-tight">
                {overallAvgAttendance}%
              </div>
              <div className="text-xs font-medium text-stone-200 mt-0.5">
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

      {/* 3. Main Content: Family Command Center */}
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
        /* Family Command Center */
        <div className="space-y-6">
          {/* Child Selector Carousel / Row (Only if parent has multiple children) */}
          {children.length > 1 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-stone-500">
                  اختر الابن لعرض ملفه ومتابعته:
                </span>
                <span className="text-xs text-stone-400 font-medium">
                  {children.length} أبناء مسجلين
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {children.map((c) => {
                  const isSelected = activeChild?.id === c.id;
                  const isFemale = c.gender === 'FEMALE';
                  const lastScore = c.recitationMetrics?.lastSession?.score;
                  const memorizedCount = c.memorizedJuzCount || 0;

                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedChildId(c.id)}
                      className={`p-3.5 rounded-2xl text-right transition-all cursor-pointer active:scale-[0.98] flex items-center gap-3 border ${
                        isSelected
                          ? 'bg-[#1C4B33]/6 border-[#1C4B33] ring-2 ring-[#1C4B33]/20 shadow-xs'
                          : 'bg-white border-stone-200/80 hover:border-stone-300 hover:bg-stone-50/60'
                      }`}
                    >
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 shadow-2xs border ${
                          isFemale
                            ? 'bg-purple-50 text-purple-700 border-purple-200/60'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200/60'
                        }`}
                      >
                        {isFemale ? '👧' : '👦'}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-xs font-bold truncate ${isSelected ? 'text-[#1C4B33]' : 'text-stone-800'}`}>
                            {c.user?.name || 'الابن'}
                          </span>
                          {isSelected && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#1C4B33] shrink-0" />
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 text-[10px] text-stone-500 mt-1">
                          <span className="font-mono font-bold text-stone-700">
                            {memorizedCount} أجزاء
                          </span>
                          <span>•</span>
                          {lastScore !== undefined ? (
                            <span className="text-emerald-700 font-bold">
                              ⭐️ {lastScore}%
                            </span>
                          ) : (
                            <span>حضور {c.attendanceMetrics?.attendanceRate ?? 100}%</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Active Child Focused Command Center Card (No Internal Tabs) */}
          {activeChild && (
            <div className="animate-in fade-in duration-200">
              <ChildOverviewCard
                child={activeChild}
                onRefresh={() => loadChildren(true)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
