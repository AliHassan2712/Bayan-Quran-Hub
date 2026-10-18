'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  WeeklyPlanItem,
  PlanStatus,
  PLAN_STATUS_LABELS,
} from '../types/plan.types';
import { planService } from '../services/plan.service';
import { halaqahService } from '@/features/halaqat';
import { studentService } from '@/features/students';
import { useAuthSession } from '@/features/auth';
import { UserRole } from '@/shared';
import { WeeklyPlanCard } from '../components/WeeklyPlanCard';
import { AdaptivePlanModal, StudentOption } from '../components/AdaptivePlanModal';
import {
  CalendarRange,
  BookOpen,
  Sparkles,
  Filter,
  CheckCircle2,
  Clock,
  Users,
  ChevronRight,
  ChevronLeft,
  Plus,
  Loader2,
  AlertCircle,
} from 'lucide-react';

interface HalaqahOption {
  id: string;
  name: string;
  level: string;
}

export const PlansView: React.FC = () => {
  const searchParams = useSearchParams();
  const initialHalaqahId = searchParams.get('halaqahId') || '';

  const { user } = useAuthSession();

  const canManage =
    user?.role === UserRole.ADMIN ||
    user?.role === UserRole.SUPERVISOR ||
    user?.role === UserRole.REGISTRAR ||
    user?.role === UserRole.TEACHER;

  // Selected state
  const [selectedHalaqahId, setSelectedHalaqahId] = useState<string>(initialHalaqahId);
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  // Halaqat & Students lists
  const [halaqat, setHalaqat] = useState<HalaqahOption[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [isLoadingHalaqat, setIsLoadingHalaqat] = useState<boolean>(true);

  // Plans state
  const [plans, setPlans] = useState<WeeklyPlanItem[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Modal
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // 1. Fetch active halaqat
  useEffect(() => {
    setIsLoadingHalaqat(true);
    halaqahService
      .getHalaqat({ status: 'ACTIVE', limit: 100 })
      .then((res) => {
        const list = res.halaqat || res.items || [];
        const mapped = list.map((h: any) => ({
          id: h.id,
          name: h.name,
          level: h.level,
        }));
        setHalaqat(mapped);
        if (!selectedHalaqahId && mapped.length > 0) {
          setSelectedHalaqahId(mapped[0].id);
        }
      })
      .catch((err) => console.error('Failed to load halaqat for plans:', err))
      .finally(() => setIsLoadingHalaqat(false));
  }, []);

  // 2. Fetch students for the modal
  useEffect(() => {
    studentService
      .getStudents({ limit: 100 })
      .then((res) => {
        const mapped: StudentOption[] = (res.students || []).map((s) => ({
          id: s.id,
          name: s.user?.name || 'طالب',
          halaqahId:
            s.halaqah?.id ||
            (s as any).currentHalaqah?._id?.toString() ||
            (s as any).currentHalaqah?.id,
          halaqahName: s.halaqah?.name || (s as any).currentHalaqah?.name,
          currentLevel: s.currentLevel,
          currentProgress: s.currentProgress,
        }));
        setStudents(mapped);
      })
      .catch((err) => console.error('Failed to load students for plans:', err));
  }, []);

  // 3. Load halaqah plans
  const loadPlans = useCallback(async (halaqahId: string) => {
    if (!halaqahId) {
      setPlans([]);
      return;
    }
    setIsLoadingPlans(true);
    setError(null);
    try {
      const data = await planService.getHalaqahPlans(halaqahId);
      setPlans(data);
    } catch (err: any) {
      console.error('Failed to load halaqah plans:', err);
      setError('تعذر استرجاع خطط الحلقة');
    } finally {
      setIsLoadingPlans(false);
    }
  }, []);

  useEffect(() => {
    if (selectedHalaqahId) {
      loadPlans(selectedHalaqahId);
    }
  }, [selectedHalaqahId, loadPlans]);

  // Filtered plans
  const filteredPlans = plans.filter((p) => {
    if (selectedStatus !== 'ALL' && p.status !== selectedStatus) return false;
    return true;
  });

  // Calculate stats
  const totalPlans = plans.length;
  const activePlansCount = plans.filter((p) => p.status === PlanStatus.ACTIVE).length;
  const completedPlansCount = plans.filter((p) => p.status === PlanStatus.COMPLETED).length;
  const averageCompletionRate =
    totalPlans > 0
      ? Math.round(
          plans.reduce((acc, p) => acc + (p.overallCompletionRate || 0), 0) / totalPlans
        )
      : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#1C4B33] text-white flex items-center justify-center shadow-sm">
            <CalendarRange className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              خطط الحفظ والمراجعة الأسبوعية
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              توزيع أوراد الحفظ والتثبيت التكيفية، متابعة إنجاز الطلاب، واعتماد الجداول
            </p>
          </div>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white text-xs sm:text-sm font-black transition-all shadow-sm active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-[#C28E5C]" />
            <span>توليد خطة أسبوعية تكيفية</span>
          </button>
        )}
      </div>

      {/* 2. Control Bar: Halaqah and Status Filters */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          {/* Halaqah Selector */}
          <div className="flex-1 min-w-[280px]">
            <label className="block text-xs font-black text-slate-700 mb-1.5">
              الحلقة القرآنية
            </label>
            <div className="relative">
              <select
                value={selectedHalaqahId}
                onChange={(e) => setSelectedHalaqahId(e.target.value)}
                className="w-full h-11 px-4 pr-10 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#1C4B33] transition-all cursor-pointer"
              >
                {halaqat.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.level})
                  </option>
                ))}
              </select>
              <BookOpen className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Status Filter Tabs */}
          <div>
            <label className="block text-xs font-black text-slate-700 mb-1.5">
              حالة الخطة
            </label>
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedStatus('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  selectedStatus === 'ALL'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                الكل
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatus(PlanStatus.ACTIVE)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  selectedStatus === PlanStatus.ACTIVE
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                سارية
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatus(PlanStatus.COMPLETED)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  selectedStatus === PlanStatus.COMPLETED
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                مكتملة
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. KPI Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <span className="text-xs font-bold text-slate-500 mb-1">إجمالي الخطط</span>
          <span className="text-2xl font-black text-slate-900">{totalPlans}</span>
          <span className="text-[11px] text-slate-400 mt-1">خطة مسجلة للحلقة</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-2xs flex flex-col justify-between">
          <span className="text-xs font-bold text-emerald-800 mb-1">الخطط السارية</span>
          <span className="text-2xl font-black text-emerald-800">{activePlansCount}</span>
          <span className="text-[11px] text-emerald-700 mt-1">قيد المتابعة والتنفيذ</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-blue-200 shadow-2xs flex flex-col justify-between">
          <span className="text-xs font-bold text-blue-800 mb-1">الخطط المكتملة</span>
          <span className="text-2xl font-black text-blue-800">{completedPlansCount}</span>
          <span className="text-[11px] text-blue-700 mt-1">أُنجزت بنجاح</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-bayan-gold/40 shadow-2xs flex flex-col justify-between">
          <span className="text-xs font-bold text-slate-700 mb-1">متوسط إنجاز الحلقة</span>
          <span className="text-2xl font-black text-slate-900">{averageCompletionRate}%</span>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
            <div
              className="bg-[#1C4B33] h-full rounded-full transition-all duration-500"
              style={{ width: `${averageCompletionRate}%` }}
            />
          </div>
        </div>
      </div>

      {/* 4. Plans List */}
      {isLoadingPlans ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-2xs text-center space-y-4">
          <Loader2 className="w-9 h-9 animate-spin text-bayan-olive-800 mx-auto" />
          <p className="text-sm font-bold text-slate-700">جاري تحميل خطط الحفظ للحلقة...</p>
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-2xs text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <CalendarRange className="w-7 h-7" />
          </div>
          <h3 className="text-base font-black text-slate-800">
            لا توجد خطط أسبوعية مطابقة في هذه الحلقة
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            يمكنك اعتماد وتوليد خطة أسبوعية تكيفية لطلاب هذه الحلقة استناداً إلى وتيرتهم ومستواهم.
          </p>
          {canManage && (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white text-xs font-black transition-all shadow-sm active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#C28E5C]" />
              <span>توليد خطة جديدة الآن</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPlans.map((plan) => (
            <WeeklyPlanCard
              key={plan._id || plan.id}
              plan={plan}
              canManage={canManage}
              onPlanUpdated={(updated) => {
                setPlans((prev) =>
                  prev.map((p) =>
                    (p._id || p.id) === (updated._id || updated.id) ? updated : p
                  )
                );
              }}
            />
          ))}
        </div>
      )}

      {/* 5. Modal */}
      {isModalOpen && (
        <AdaptivePlanModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          studentsList={students}
          onSuccess={(newPlan) => {
            setPlans((prev) => [newPlan, ...prev]);
            if (newPlan.halaqah?._id || newPlan.halaqah?.id) {
              setSelectedHalaqahId(
                (newPlan.halaqah._id || newPlan.halaqah.id).toString()
              );
            }
          }}
        />
      )}
    </div>
  );
};
