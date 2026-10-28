'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  WeeklyPlanItem,
  PlanStatus,
  PLAN_STATUS_BADGES,
  PLAN_STATUS_LABELS,
  TARGET_PACE_LABELS,
  DayOfWeek,
  DailyTargetStatus,
  DAY_OF_WEEK_LABELS,
  DAILY_TARGET_STATUS_CONFIG,
} from '../types/plan.types';
import { planService } from '../services/plan.service';
import { halaqahService } from '@/features/halaqat';
import { studentService } from '@/features/students';
import { useAuthSession } from '@/features/auth';
import { UserRole, formatStudentQuranLevel } from '@/shared';
import { AdaptivePlanModal, StudentOption } from '../components/AdaptivePlanModal';
import {
  CalendarRange,
  BookOpen,
  Sparkles,
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  AlertCircle,
  Eye,
  X,
  ExternalLink,
  Bot,
  Brain,
  ShieldCheck,
  ChevronDown,
  Calendar,
  MessageSquareQuote,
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
  const isTeacher = user?.role === UserRole.TEACHER;

  const canManage =
    user?.role === UserRole.ADMIN ||
    user?.role === UserRole.SUPERVISOR ||
    user?.role === UserRole.REGISTRAR ||
    user?.role === UserRole.TEACHER;

  // Selected filters
  const [selectedHalaqahId, setSelectedHalaqahId] = useState<string>(() => {
    if (initialHalaqahId) return initialHalaqahId;
    if (user?.role === UserRole.TEACHER && user?.halaqahId) return user.halaqahId;
    return '';
  });
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  // Keep selectedHalaqahId in sync if teacher's halaqahId loads later
  useEffect(() => {
    if (isTeacher && user?.halaqahId && !selectedHalaqahId) {
      setSelectedHalaqahId(user.halaqahId);
    }
  }, [isTeacher, user?.halaqahId, selectedHalaqahId]);

  // Halaqat & Students lists
  const [halaqat, setHalaqat] = useState<HalaqahOption[]>([]);
  const [halaqahStudents, setHalaqahStudents] = useState<StudentOption[]>([]);
  const [isLoadingHalaqat, setIsLoadingHalaqat] = useState<boolean>(true);

  // Plans state
  const [plans, setPlans] = useState<WeeklyPlanItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [preselectedStudentForModal, setPreselectedStudentForModal] = useState<StudentOption | null>(null);
  const [activePlanDetail, setActivePlanDetail] = useState<WeeklyPlanItem | null>(null);
  const [isUpdatingTarget, setIsUpdatingTarget] = useState<string | null>(null);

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

  // 2. Load halaqah students & plans strictly for the selected halaqah
  const loadHalaqahData = useCallback(async (halaqahId: string) => {
    if (!halaqahId) {
      setPlans([]);
      setHalaqahStudents([]);
      return;
    }
    setIsLoadingData(true);
    setError(null);
    try {
      const [plansData, studentsData] = await Promise.all([
        planService.getHalaqahPlans(halaqahId),
        studentService.getStudentsByHalaqah(halaqahId),
      ]);
      setPlans(plansData);

      const mappedStudents: StudentOption[] = (studentsData || []).map((s: any) => ({
        id: s.id || s._id,
        name: s.user?.name || 'طالب',
        halaqahId,
        halaqahName: s.halaqah?.name || halaqat.find((h) => h.id === halaqahId)?.name,
        currentLevel: s.currentLevel,
        currentProgress: s.currentProgress,
      }));
      setHalaqahStudents(mappedStudents);
    } catch (err: any) {
      console.error('Failed to load halaqah plans and students:', err);
      setError('تعذر استرجاع بيانات الحلقة وخططها الأسبوعية');
    } finally {
      setIsLoadingData(false);
    }
  }, [halaqat]);

  useEffect(() => {
    if (selectedHalaqahId) {
      loadHalaqahData(selectedHalaqahId);
    }
  }, [selectedHalaqahId, loadHalaqahData]);

  // Build mapping between halaqah students and their plans
  const studentPlansMap = new Map<string, WeeklyPlanItem>();
  plans.forEach((p) => {
    const studentObj = p.student as any;
    const sId = studentObj?._id || studentObj?.id || studentObj;
    if (sId) {
      studentPlansMap.set(sId.toString(), p);
    }
  });

  // Combine halaqah students with their plans
  const rosterRows = halaqahStudents.map((st) => {
    const plan = studentPlansMap.get(st.id.toString()) || null;
    return {
      student: st,
      plan,
    };
  });

  // Filter roster by plan status
  const filteredRoster = rosterRows.filter(({ plan }) => {
    if (selectedStatus === 'ALL') return true;
    if (selectedStatus === 'WITHOUT_PLAN') return !plan || plan.status !== PlanStatus.ACTIVE;
    if (selectedStatus === PlanStatus.ACTIVE) return plan?.status === PlanStatus.ACTIVE;
    if (selectedStatus === PlanStatus.COMPLETED) return plan?.status === PlanStatus.COMPLETED;
    return true;
  });

  // KPI calculations
  const totalStudentsInHalaqah = halaqahStudents.length;
  const activePlansCount = plans.filter((p) => p.status === PlanStatus.ACTIVE).length;
  const completedPlansCount = plans.filter((p) => p.status === PlanStatus.COMPLETED).length;
  const studentsWithoutPlanCount = Math.max(0, totalStudentsInHalaqah - activePlansCount);
  const averageCompletionRate =
    plans.length > 0
      ? Math.round(
          plans.reduce((acc, p) => acc + (p.overallCompletionRate || 0), 0) / plans.length
        )
      : 0;

  // Single Day Target Status Update
  const handleUpdateTargetStatus = async (
    planId: string,
    dayOfWeek: DayOfWeek,
    newStatus: DailyTargetStatus
  ) => {
    if (!canManage) return;
    setIsUpdatingTarget(dayOfWeek);

    try {
      const updatedPlan = await planService.updateDailyTargetStatus(planId, {
        dayOfWeek,
        status: newStatus,
      });

      // Update in main list
      setPlans((prev) =>
        prev.map((p) =>
          (p._id || p.id) === (updatedPlan._id || updatedPlan.id) ? updatedPlan : p
        )
      );

      // Update in active detail modal
      if (
        activePlanDetail &&
        (activePlanDetail._id || activePlanDetail.id) === (updatedPlan._id || updatedPlan.id)
      ) {
        setActivePlanDetail(updatedPlan);
      }
    } catch (err) {
      console.error('Failed to update target status:', err);
    } finally {
      setIsUpdatingTarget(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#1C4B33] text-white flex items-center justify-center shadow-xs">
            <CalendarRange className="w-5 h-5 text-[#C28E5C]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
              {isTeacher ? 'خطط حفظ حلقتي القرآنية' : 'جدول خطط الحفظ الأسبوعية'}
            </h1>
            <p className="text-xs text-stone-500 font-normal">
              {isTeacher
                ? `متابعة أوراد طلاب ${user?.halaqahName || 'حلقتك'}، رصد إنجاز الأيام، واعتماد الخطط التكيفية بالذكاء الاصطناعي`
                : 'متابعة ورد كل طالب، رصد إنجاز الأيام، واعتماد الخطط التكيفية'}
            </p>
          </div>
        </div>

        {canManage && (
          <button
            type="button"
            disabled={halaqahStudents.length === 0}
            onClick={() => {
              setPreselectedStudentForModal(null);
              setIsCreateModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1C4B33] hover:bg-[#153a27] text-white text-xs sm:text-sm font-bold transition-all shadow-xs active:scale-[0.98] cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Sparkles className="w-4 h-4 text-[#C28E5C]" />
            <span>توليد خطة جديدة بالـ AI</span>
          </button>
        )}
      </div>

      {/* 2. Control Bar: Halaqah and Status Filters */}
      <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          {/* Halaqah Selector or Locked Teacher Badge */}
          <div className="flex-1 min-w-[280px]">
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              {isTeacher ? 'حلقتي القرآنية' : 'الحلقة القرآنية'}
            </label>
            {isTeacher ? (
              <div className="h-11 px-4 rounded-xl bg-stone-50 border border-stone-200 text-stone-900 text-sm font-bold flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#1C4B33] shrink-0" />
                  <span>
                    {halaqat.find((h) => h.id === selectedHalaqahId)?.name ||
                      user?.halaqahName ||
                      'حلقتي القرآنية'}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-stone-600 bg-white px-2.5 py-0.5 rounded-lg border border-stone-200">
                  حلقتك المعتمدة
                </span>
              </div>
            ) : (
              <div className="relative">
                <select
                  value={selectedHalaqahId}
                  onChange={(e) => setSelectedHalaqahId(e.target.value)}
                  className="w-full h-11 px-4 pr-10 rounded-xl bg-stone-50/60 border border-stone-200 text-stone-900 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4B33]/20 focus:border-[#1C4B33] transition-all cursor-pointer"
                >
                  {halaqat.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.level})
                    </option>
                  ))}
                </select>
                <BookOpen className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            )}
          </div>

          {/* Status Filter Tabs */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              تصفية طلاب الحلقة
            </label>
            <div className="flex flex-wrap items-center gap-1 bg-stone-100/80 p-1 rounded-2xl border border-stone-200/60">
              <button
                type="button"
                onClick={() => setSelectedStatus('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
                  selectedStatus === 'ALL'
                    ? 'bg-white text-stone-900 shadow-xs font-bold border border-stone-200/50'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                الكل ({totalStudentsInHalaqah})
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatus(PlanStatus.ACTIVE)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
                  selectedStatus === PlanStatus.ACTIVE
                    ? 'bg-[#1C4B33] text-white shadow-xs font-bold'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                سارية ({activePlansCount})
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatus('WITHOUT_PLAN')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
                  selectedStatus === 'WITHOUT_PLAN'
                    ? 'bg-[#C28E5C] text-white shadow-xs font-bold'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                بحاجة لخطة ({studentsWithoutPlanCount})
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatus(PlanStatus.COMPLETED)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
                  selectedStatus === PlanStatus.COMPLETED
                    ? 'bg-stone-800 text-white shadow-xs font-bold'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                مكتملة ({completedPlansCount})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. KPI Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-stone-500 mb-1">طلاب الحلقة المقيدون</span>
          <span className="text-2xl font-bold font-mono text-stone-900">{totalStudentsInHalaqah}</span>
          <span className="text-[11px] text-stone-400 mt-1">طالب مسجل في الحلقة</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-emerald-800 mb-1">الخطط السارية المعتمدة</span>
          <span className="text-2xl font-bold font-mono text-emerald-800">{activePlansCount}</span>
          <span className="text-[11px] text-stone-400 mt-1">قيد المتابعة والتنفيذ</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-[#875A34] mb-1">طلاب بحاجة لخطة</span>
          <span className="text-2xl font-bold font-mono text-[#875A34]">{studentsWithoutPlanCount}</span>
          <span className="text-[11px] text-stone-400 mt-1">لم تعتمد خطتهم بعد</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-stone-700 mb-1">متوسط إنجاز الأوراد</span>
          <span className="text-2xl font-bold font-mono text-stone-900">{averageCompletionRate}%</span>
          <div className="w-full bg-stone-100 rounded-full h-1.5 mt-2 overflow-hidden">
            <div
              className="bg-[#1C4B33] h-full rounded-full transition-all duration-500"
              style={{ width: `${averageCompletionRate}%` }}
            />
          </div>
        </div>
      </div>

      {/* 4. Organized Students Weekly Plans Table */}
      {isLoadingData ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-2xs text-center space-y-4">
          <Loader2 className="w-9 h-9 animate-spin text-bayan-olive-800 mx-auto" />
          <p className="text-sm font-bold text-slate-700">جاري تحميل طلاب الحلقة وخططهم الأسبوعية...</p>
        </div>
      ) : halaqahStudents.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-2xs text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Users className="w-7 h-7" />
          </div>
          <h3 className="text-base font-black text-slate-800">
            لا يوجد طلاب مقيدون في هذه الحلقة حالياً
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            الحلقة خالية من الطلاب. يمكنك إلحاق الطلاب بها من شاشة إدارة الحلقات أو تسجيل طالب جديد.
          </p>
          <Link
            href={`/dashboard/halaqat/${selectedHalaqahId}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white text-xs font-black transition-all shadow-sm active:scale-95"
          >
            <span>إدارة طلاب الحلقة في شاشة الحلقة ←</span>
          </Link>
        </div>
      ) : filteredRoster.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-2xs text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <CalendarRange className="w-7 h-7" />
          </div>
          <h3 className="text-base font-black text-slate-800">
            لا يوجد طلاب يطابقون فلتر التصفية المحدد
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            جرب التبديل إلى تبويب "الكل" لعرض جميع طلاب الحلقة.
          </p>
          <button
            type="button"
            onClick={() => setSelectedStatus('ALL')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black transition-all cursor-pointer"
          >
            <span>عرض جميع الطلاب</span>
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h2 className="text-base font-black text-slate-900">
                قائمة طلاب الحلقة وخططهم الأسبوعية ({filteredRoster.length} من أصل {halaqahStudents.length})
              </h2>
              <p className="text-xs text-slate-500">
                بيانات الحلقة محددة ومعزولة تماماً — انقر على «متابعة الورد» لمتابعة الإنجاز أو «توليد بالـ AI» لاعتماد خطة جديدة
              </p>
            </div>
            <span className="text-xs font-bold text-slate-500 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
              الأسبوع الجاري
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/60 text-slate-700 text-xs font-black">
                  <th className="py-3.5 px-4 w-12 text-center">#</th>
                  <th className="py-3.5 px-4">الطالب</th>
                  <th className="py-3.5 px-4">الورد المستهدف للأسبوع</th>
                  <th className="py-3.5 px-4 text-center">الوتيرة</th>
                  <th className="py-3.5 px-4 text-center">نسبة الإنجاز</th>
                  <th className="py-3.5 px-4 text-center">حالة الخطة</th>
                  <th className="py-3.5 px-4 text-center">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRoster.map(({ student, plan }, index) => {
                  const studentName = student.name;
                  const studentId = student.id;

                  const statusConfig = plan
                    ? PLAN_STATUS_BADGES[plan.status] || PLAN_STATUS_BADGES[PlanStatus.ACTIVE]
                    : { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' };

                  // Get first day new memorization target as week summary
                  const firstTarget = plan?.dailyTargets?.[0]?.newMemorization;
                  const weekSummary = plan
                    ? firstTarget
                      ? `سورة ${firstTarget.surahName} (${firstTarget.fromAyah} - ...)`
                      : 'خطة حفظ ومراجعة'
                    : null;

                  const completionRate = plan?.overallCompletionRate ?? 0;
                  const rateColor =
                    completionRate >= 80
                      ? 'text-emerald-700 bg-emerald-50'
                      : completionRate >= 50
                      ? 'text-amber-700 bg-amber-50'
                      : 'text-slate-700 bg-slate-100';

                  return (
                    <tr
                      key={studentId}
                      className="hover:bg-slate-50/80 transition-colors group"
                    >
                      {/* Index */}
                      <td className="py-4 px-4 text-center text-xs font-bold text-slate-400">
                        {index + 1}
                      </td>

                      {/* Student info */}
                      <td className="py-4 px-4">
                        <div className="flex flex-col">
                          <Link
                            href={`/dashboard/students/${studentId}`}
                            className="font-black text-slate-900 group-hover:text-bayan-olive-800 transition-colors inline-flex items-center gap-1.5"
                          >
                            <span>{studentName}</span>
                            <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-bayan-olive-800" />
                          </Link>
                          {student.currentLevel && (
                            <span className="text-[11px] font-bold text-slate-500 mt-0.5">
                              {formatStudentQuranLevel(student.currentLevel)}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Target Summary */}
                      <td className="py-4 px-4">
                        {plan ? (
                          <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                            <span className="text-xs font-bold text-slate-800">
                              {weekSummary}
                            </span>
                            {plan.aiRecommendation && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-black border border-amber-300">
                                <Sparkles className="w-2.5 h-2.5 text-amber-600" />
                                <span>AI</span>
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 font-medium italic">
                            لا توجد خطة معتمدة لهذا الأسبوع
                          </span>
                        )}
                      </td>

                      {/* Pace */}
                      <td className="py-4 px-4 text-center">
                        {plan ? (
                          <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-bold bg-[#1C4B33]/10 text-[#1C4B33] border border-[#1C4B33]/20">
                            {TARGET_PACE_LABELS[plan.targetPace] || plan.targetPace}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-300">-</span>
                        )}
                      </td>

                      {/* Completion Rate */}
                      <td className="py-4 px-4 text-center">
                        {plan ? (
                          <div className="inline-flex flex-col items-center gap-1">
                            <span className={`px-2.5 py-0.5 rounded-md text-xs font-black ${rateColor}`}>
                              {completionRate}%
                            </span>
                            <div className="w-16 bg-slate-100 rounded-full h-1 overflow-hidden">
                              <div
                                className="bg-[#1C4B33] h-full rounded-full transition-all"
                                style={{ width: `${completionRate}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-300">-</span>
                        )}
                      </td>

                      {/* Plan Status */}
                      <td className="py-4 px-4 text-center">
                        {plan ? (
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-black border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}
                          >
                            {PLAN_STATUS_LABELS[plan.status] || plan.status}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            بحاجة لخطة
                          </span>
                        )}
                      </td>

                      {/* Action Button */}
                      <td className="py-4 px-4 text-center">
                        {plan ? (
                          <button
                            type="button"
                            onClick={() => setActivePlanDetail(plan)}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white text-xs font-black transition-all shadow-2xs active:scale-95 cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#C28E5C]" />
                            <span>متابعة الورد</span>
                          </button>
                        ) : (
                          canManage && (
                            <button
                              type="button"
                              onClick={() => {
                                setPreselectedStudentForModal(student);
                                setIsCreateModalOpen(true);
                              }}
                              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#C28E5C] hover:bg-[#a87444] text-white text-xs font-black transition-all shadow-2xs active:scale-95 cursor-pointer whitespace-nowrap"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                              <span>توليد بالـ AI ✨</span>
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Focused Student Plan Details Modal (Clean & Distraction-Free!) */}
      {activePlanDetail && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative bg-white rounded-3xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#1C4B33] text-white flex items-center justify-center shadow-sm">
                  <CalendarRange className="w-5 h-5 text-[#C28E5C]" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900">
                    خطة الطالب:{' '}
                    {activePlanDetail.student?.user?.name ||
                      (activePlanDetail.student as any)?.name ||
                      'طالب'}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium mt-0.5">
                    <span>
                      الأسبوع:{' '}
                      {new Date(activePlanDetail.weekStartDate).toLocaleDateString('ar-EG', {
                        month: 'short',
                        day: 'numeric',
                      })}{' '}
                      -{' '}
                      {new Date(activePlanDetail.weekEndDate).toLocaleDateString('ar-EG', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    <span>•</span>
                    <span className="font-bold text-[#1C4B33]">
                      وتيرة: {TARGET_PACE_LABELS[activePlanDetail.targetPace] || activePlanDetail.targetPace}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActivePlanDetail(null)}
                className="w-8 h-8 rounded-xl bg-slate-200/70 hover:bg-slate-300 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body: Daily Targets List */}
            <div className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* AI Recommendation Callout if present */}
              {activePlanDetail.aiRecommendation && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50/90 via-orange-50/80 to-amber-50/90 border border-amber-200 text-xs space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-black text-amber-950 flex items-center gap-1.5">
                      <Bot className="w-4 h-4 text-emerald-700" />
                      <span>تشخيص وتوجيه المستشار التربوي الذكي (AI):</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black text-amber-900 bg-white/90 px-2.5 py-0.5 rounded-md border border-amber-200 shadow-3xs">
                        التركيز: {activePlanDetail.aiRecommendation.primaryFocus}
                      </span>
                      {activePlanDetail.aiRecommendation.learningVelocity && (
                        <span className="text-[11px] font-bold text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          سرعة التعلم:{' '}
                          {activePlanDetail.aiRecommendation.learningVelocity === 'HIGH'
                            ? 'سريعة ومتقدمة'
                            : activePlanDetail.aiRecommendation.learningVelocity === 'STRUGGLING'
                            ? 'تحتاج دعماً وتثبيتاً'
                            : 'منتظمة ومستقرة'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1 bg-white/80 p-3 rounded-xl border border-amber-200/80">
                    <span className="font-black text-[#1C4B33] flex items-center gap-1">
                      <MessageSquareQuote className="w-3.5 h-3.5 text-[#1C4B33]" />
                      توجيه المحفّظ داخل الحلقة:
                    </span>
                    <p className="text-slate-700 font-medium leading-relaxed">
                      {activePlanDetail.aiRecommendation.pedagogicalAdvice}
                    </p>
                  </div>

                  {activePlanDetail.aiRecommendation.parentAdvice && (
                    <div className="space-y-1 bg-white/80 p-3 rounded-xl border border-amber-200/80">
                      <span className="font-black text-amber-900 flex items-center gap-1">
                        <MessageSquareQuote className="w-3.5 h-3.5 text-[#C28E5C]" />
                        رسالة المتابعة لولي الأمر:
                      </span>
                      <p className="text-slate-700 font-medium leading-relaxed">
                        {activePlanDetail.aiRecommendation.parentAdvice}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Day-by-Day Cards */}
              <div className="space-y-3">
                <span className="text-xs font-black text-slate-800 block">
                  الأوراد اليومية وإنجاز التسميع:
                </span>

                {(activePlanDetail.dailyTargets || []).map((target, idx) => {
                  const isDayPending = isUpdatingTarget === target.dayOfWeek;

                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl border border-slate-200/90 bg-white hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs"
                    >
                      {/* Day Name and Ranges */}
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-xl bg-[#1C4B33] text-white text-xs font-black">
                            {DAY_OF_WEEK_LABELS[target.dayOfWeek]}
                          </span>
                          <span className="text-xs font-bold text-slate-500">
                            {new Date(target.date).toLocaleDateString('ar-EG', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                          {target.verifiedAt && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                              <ShieldCheck className="w-3 h-3 text-emerald-600" />
                              <span>مُعتمد</span>
                            </span>
                          )}
                        </div>

                        {/* Range tags */}
                        <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                          {target.newMemorization && (
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 font-bold">
                              🟢 حفظ: {target.newMemorization.description}
                            </span>
                          )}
                          {target.minorReview && (
                            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-900 border border-blue-200 font-bold">
                              🔵 مراجعة: {target.minorReview.description}
                            </span>
                          )}
                          {target.majorReview && (
                            <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 font-bold">
                              🟡 تثبيت: {target.majorReview.description}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 3 Status Buttons: Done / Partial / Missed */}
                      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-2xl border border-slate-200 shrink-0 self-start md:self-center">
                        {/* COMPLETED */}
                        <button
                          type="button"
                          disabled={!canManage || isDayPending}
                          onClick={() =>
                            handleUpdateTargetStatus(
                              activePlanDetail._id || activePlanDetail.id || '',
                              target.dayOfWeek,
                              DailyTargetStatus.COMPLETED
                            )
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs transition-all flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed ${
                            target.status === DailyTargetStatus.COMPLETED
                              ? DAILY_TARGET_STATUS_CONFIG[DailyTargetStatus.COMPLETED].activeBtn
                              : 'bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>مُنجز</span>
                        </button>

                        {/* PARTIAL */}
                        <button
                          type="button"
                          disabled={!canManage || isDayPending}
                          onClick={() =>
                            handleUpdateTargetStatus(
                              activePlanDetail._id || activePlanDetail.id || '',
                              target.dayOfWeek,
                              DailyTargetStatus.PARTIAL
                            )
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs transition-all flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed ${
                            target.status === DailyTargetStatus.PARTIAL
                              ? DAILY_TARGET_STATUS_CONFIG[DailyTargetStatus.PARTIAL].activeBtn
                              : 'bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>جزئي</span>
                        </button>

                        {/* MISSED */}
                        <button
                          type="button"
                          disabled={!canManage || isDayPending}
                          onClick={() =>
                            handleUpdateTargetStatus(
                              activePlanDetail._id || activePlanDetail.id || '',
                              target.dayOfWeek,
                              DailyTargetStatus.MISSED
                            )
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs transition-all flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed ${
                            target.status === DailyTargetStatus.MISSED
                              ? DAILY_TARGET_STATUS_CONFIG[DailyTargetStatus.MISSED].activeBtn
                              : 'bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5 text-rose-600" />
                          <span>فائت</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setActivePlanDetail(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition-all cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Create Adaptive Plan Modal */}
      {isCreateModalOpen && (
        <AdaptivePlanModal
          isOpen={isCreateModalOpen}
          onClose={() => {
            setIsCreateModalOpen(false);
            setPreselectedStudentForModal(null);
          }}
          studentsList={halaqahStudents}
          preselectedStudent={preselectedStudentForModal}
          onSuccess={() => {
            setIsCreateModalOpen(false);
            setPreselectedStudentForModal(null);
            if (selectedHalaqahId) {
              loadHalaqahData(selectedHalaqahId);
            }
          }}
        />
      )}
    </div>
  );
};
