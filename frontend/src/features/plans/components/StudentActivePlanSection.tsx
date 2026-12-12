'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { WeeklyPlanItem } from '../types/plan.types';
import { planService } from '../services/plan.service';
import { WeeklyPlanCard } from './WeeklyPlanCard';
import { AdaptivePlanModal, StudentOption } from './AdaptivePlanModal';
import { StudentPlansHistoryCard } from './StudentPlansHistoryCard';
import {
  CalendarRange,
  Sparkles,
  Loader2,
  History,
  CheckCircle2,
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
  const [activeTab, setActiveTab] = useState<'CURRENT' | 'HISTORY'>('CURRENT');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [historyKey, setHistoryKey] = useState<number>(0);

  const fetchActivePlan = useCallback(async () => {
    if (!studentId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const plan = await planService.getStudentActivePlan(studentId);
      if (
        plan &&
        ((plan as any)._id || (plan as any).id) &&
        Array.isArray((plan as any).dailyTargets)
      ) {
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

  const handlePlanSuccess = (newPlan: WeeklyPlanItem) => {
    setActivePlan(newPlan);
    setHistoryKey((prev) => prev + 1);
  };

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
      {/* شريط الترويسة */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-bayan-olive-50 text-bayan-olive-900 flex items-center justify-center border border-bayan-olive-200 shadow-2xs">
            <CalendarRange className="w-5 h-5 text-bayan-olive-800" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900">
              خطط الحفظ والمراجعة الأسبوعية
            </h3>
            <p className="text-xs text-slate-500">
              الخطة التكيفية المعتمدة والأرشيف التراكمي لأسابيع الحفظ السابقة
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* مبدّل التبويبات */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 border border-slate-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('CURRENT')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'CURRENT'
                  ? 'bg-white text-slate-900 shadow-2xs font-black'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              الخطة الحالية
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('HISTORY')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'HISTORY'
                  ? 'bg-white text-slate-900 shadow-2xs font-black'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5 text-[#C28E5C]" />
              <span>أرشيف الخطط</span>
            </button>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white font-extrabold text-xs transition-all shadow-sm active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-[#C28E5C]" />
              <span>{activePlan ? 'توليد خطة جديدة بالـ AI' : 'توليد بالـ AI ✨'}</span>
            </button>
          )}
        </div>
      </div>

      {/* التبويب 1: الخطة النشطة الحالية */}
      {activeTab === 'CURRENT' && (
        <>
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
                يقوم الذكاء الاصطناعي (AI) بتحليل مستوى الطالب التراكمي وتسميعه وحضوره لتوليد الخطة المثلى تلقائياً دون أي عناء.
              </p>
              {canManage && (
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white text-xs font-black transition-all shadow-sm active:scale-95 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#C28E5C]" />
                  <span>توليد الخطة الذكية بالـ AI الآن</span>
                </button>
              )}
            </div>
          )}
        </>
      )}

      {/* التبويب 2: الأرشيف التاريخي */}
      {activeTab === 'HISTORY' && (
        <StudentPlansHistoryCard
          key={historyKey}
          studentId={studentId}
          studentName={studentInfo?.name}
        />
      )}

      {/* النافذة المنبثقة: توليد الخطة بالذكاء الاصطناعي وضبط المعلم الدقيق */}
      {isModalOpen && (
        <AdaptivePlanModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          studentsList={[studentOption]}
          preselectedStudent={studentOption}
          onSuccess={handlePlanSuccess}
        />
      )}
    </div>
  );
};
