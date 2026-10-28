'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  RotateCw,
  HeartHandshake,
  AlertCircle,
  Loader2,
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
    <div className="space-y-6 animate-in fade-in duration-200 [direction:rtl] max-w-5xl mx-auto">
      {/* Apple-Style Quiet Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1 pb-2">
        <div className="space-y-1">
          <span className="text-xs font-semibold text-stone-500 block">
            بوابة العائلة والأبناء
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
            متابعة الأبناء في الحلقات
          </h1>
          <p className="text-xs text-stone-500 font-normal">
            إجمالي {totalChildren} أبناء مسجلين بحصيلة {totalAjzaMemorized} أجزاء محفوظة ومعدل التزام {overallAvgAttendance}%.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadChildren(true)}
          disabled={loading || refreshing}
          className="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer self-start sm:self-auto"
          title="تحديث البيانات"
        >
          <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-stone-700' : ''}`} />
        </button>
      </header>

      {/* Error Message Alert */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <div className="text-xs font-bold">{error}</div>
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-3xl border border-stone-200/60 shadow-xs">
          <Loader2 className="w-7 h-7 text-[#1C4B33] animate-spin mb-3" />
          <p className="text-sm font-semibold text-stone-800">
            جاري جلب السجلات الأكاديمية للأبناء...
          </p>
        </div>
      ) : children.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-4 bg-white rounded-3xl border border-dashed border-stone-300 text-center shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-stone-100 flex items-center justify-center text-3xl mb-3">
            👨‍👩‍👧‍👦
          </div>
          <h3 className="text-base font-bold text-stone-900 mb-1">
            لا يوجد أبناء مسجلون مرتبطون بحسابك حالياً
          </h3>
          <p className="text-xs text-stone-500 max-w-sm leading-relaxed mb-4">
            يرجى تزويد إدارة التسجيل وشؤون الطلاب برقم هاتفك لربط ملفاتهم بحسابك تلقائياً.
          </p>
          <div className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl bg-stone-100 text-stone-700">
            <HeartHandshake className="w-4 h-4 text-[#1C4B33]" />
            <span>نحن في خدمتكم ويسرنا تواصلكم مع إدارة المركز</span>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Child Selector Row (Only if multiple children) */}
          {children.length > 1 && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-stone-500 block px-1">
                اختر الابن لعرض تفاصيله:
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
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
                      className={`p-3 rounded-2xl text-right transition-all cursor-pointer active:scale-[0.98] flex items-center gap-3 border ${
                        isSelected
                          ? 'bg-[#1C4B33]/6 border-[#1C4B33] ring-2 ring-[#1C4B33]/20 shadow-xs'
                          : 'bg-white border-stone-200/80 hover:border-stone-300 hover:bg-stone-50/60'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border ${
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

                        <div className="flex items-center gap-1.5 text-[10px] text-stone-500 mt-0.5">
                          <span className="font-mono font-bold text-stone-700">
                            {memorizedCount} أجزاء
                          </span>
                          <span>•</span>
                          {lastScore !== undefined ? (
                            <span className="text-emerald-700 font-bold">
                              {lastScore}% آخر تسميع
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

          {/* Active Child Focused Card */}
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
