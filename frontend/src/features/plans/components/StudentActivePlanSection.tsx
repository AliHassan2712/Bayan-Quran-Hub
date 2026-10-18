'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { WeeklyPlanItem } from '../types/plan.types';
import { planService } from '../services/plan.service';
import { WeeklyPlanCard } from './WeeklyPlanCard';
import { AdaptivePlanModal, StudentOption } from './AdaptivePlanModal';
import {
  CalendarRange,
  Plus,
  Sparkles,
  Loader2,
  AlertCircle,
} from 'lucide-react';

interface StudentActivePlanSectionProps {
  studentId: string;
  studentInfo?: {
    id: string;
    name: string;
    halaqahId?: string;
    halaqahName?: string;
    currentLevel?: string;
  };
  canManage?: boolean;
}

export const StudentActivePlanSection: React.FC<StudentActivePlanSectionProps> = ({
  studentId,
  studentInfo,
  canManage = false,
}) => {
  const [activePlan, setActivePlan] = useState<WeeklyPlanItem | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const fetchActivePlan = useCallback(async () => {
    if (!studentId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const plan = await planService.getStudentActivePlan(studentId);
      if (plan && ((plan as any)._id || (plan as any).id) && Array.isArray((plan as any).dailyTargets)) {
        setActivePlan(plan);
      } else {
        setActivePlan(null);
      }
    } catch (err: any) {
      console.error('Failed to load active plan for student:', err);
      setError('تعذر تحميل الخطة الأسبوعية');
    } finally {
      setIsLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    fetchActivePlan();
  }, [fetchActivePlan]);

  const studentOption: StudentOption = {
    id: studentId,
    name: studentInfo?.name || 'الطالب',
    halaqahId: studentInfo?.halaqahId,
    halaqahName: studentInfo?.halaqahName,
    currentLevel: studentInfo?.currentLevel,
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-2xs text-center py-10 space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-bayan-olive-800 mx-auto" />
        <p className="text-xs font-bold text-slate-500">جاري تحميل خطة الحفظ الأسبوعية...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-bayan-olive-50 text-bayan-olive-900 flex items-center justify-center border border-bayan-olive-200">
            <CalendarRange className="w-5 h-5 text-bayan-olive-800" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900">
              خطة الحفظ والمراجعة الأسبوعية
            </h3>
            <p className="text-xs text-slate-500">
              جدول الورد اليومي التكيفي المعتمد من الشيخ للأسبوع الحالي
            </p>
          </div>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white font-extrabold text-xs transition-all shadow-sm active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-[#C28E5C]" />
            <span>{activePlan ? 'تحديث / توليد خطة جديدة' : 'توليد خطة أسبوعية تكيفية'}</span>
          </button>
        )}
      </div>

      {/* Plan Card or Empty State */}
      {activePlan ? (
        <WeeklyPlanCard
          plan={activePlan}
          canManage={canManage}
          onPlanUpdated={(updated) => setActivePlan(updated)}
        />
      ) : (
        <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-2xs text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <CalendarRange className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-black text-slate-800">
            لا توجد خطة أسبوعية نشطة لهذا الطالب حالياً
          </h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            يمكن للشيخ المحفّظ أو المشرف توليد خطة تكيفية ذكية بنقرة واحدة استناداً إلى تقدم الطالب في المصحف.
          </p>
          {canManage && (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white text-xs font-black transition-all shadow-sm active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#C28E5C]" />
              <span>توليد خطة تكيفية الآن</span>
            </button>
          )}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <AdaptivePlanModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          studentsList={[studentOption]}
          preselectedStudent={studentOption}
          onSuccess={(newPlan) => setActivePlan(newPlan)}
        />
      )}
    </div>
  );
};
