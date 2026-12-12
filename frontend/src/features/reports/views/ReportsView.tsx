'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  BarChart3,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { reportService } from '../services/report.service';
import {
  StudentMonthlyReportResponse,
  InstitutionalAnalytics,
  ReportStudentOption,
} from '../types/report.types';
import { StudentSelectorCard } from '../components/StudentSelectorCard';
import { AiReportCard } from '../components/AiReportCard';
import { AnalyticsOverviewView } from '../components/AnalyticsOverviewView';
import { useAuthSession } from '@/features/auth';
import { UserRole } from '@/shared';

export const ReportsView: React.FC = () => {
  const { user } = useAuthSession();
  const isTeacher = user?.role === UserRole.TEACHER;

  const [activeTab, setActiveTab] = useState<'ai-reports' | 'analytics'>('ai-reports');

  // قائمة الطلاب لاختيارهم في شاشة التقارير
  const [students, setStudents] = useState<ReportStudentOption[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

  // حالة التقرير الذكي (يُولّد فقط عند ضغط المستخدم على الزر وبوجود اتصال بالذكاء الاصطناعي)
  const [reportData, setReportData] = useState<StudentMonthlyReportResponse | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // حالة التحليلات المؤسسية المدعومة بالذكاء الاصطناعي
  const [analytics, setAnalytics] = useState<InstitutionalAnalytics | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  // جلب قائمة الطلاب المتاحين للمستخدم الحالي
  useEffect(() => {
    let mounted = true;
    reportService
      .getStudentsForReports()
      .then((data) => {
        if (!mounted) return;
        setStudents(data);
        if (data.length > 0) {
          setSelectedStudentId(data[0].id);
        }
      })
      .catch((err) => {
        console.error('فشل جلب قائمة الطلاب للتقارير:', err);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // توليد التقرير الشهري بالذكاء الاصطناعي عند طلب المستخدم
  const handleGenerateReport = useCallback(
    async (studentId: string, month: string) => {
      if (!studentId) return;

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setReportData(null);
        setReportError(
          'لا يوجد اتصال بالإنترنت. يتطلب توليد التقرير التحليلي اتصالاً نشطاً بمحرك الذكاء الاصطناعي (Gemini AI).'
        );
        return;
      }

      setIsGenerating(true);
      setReportError(null);

      try {
        const result = await reportService.generateStudentMonthlyReport(studentId, month);
        if (!result?.report?.generatedByAI) {
          setReportData(null);
          setReportError('تعذر التحقق من توليد التقرير عبر الذكاء الاصطناعي.');
          return;
        }
        setReportData(result);
      } catch (err: any) {
        setReportData(null);
        setReportError(err?.message || 'تعذر توليد التقرير الذكي، يرجى التأكد من اتصال الإنترنت والمحاولة لاحقاً');
      } finally {
        setIsGenerating(false);
      }
    },
    []
  );

  // جلب التحليلات المؤسسية وقراءتها عبر الذكاء الاصطناعي
  const loadAnalytics = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAnalytics(null);
      setAnalyticsError(
        'لا يوجد اتصال بالإنترنت. تتطلب التحليلات الذكية اتصالاً نشطاً بمحرك الذكاء الاصطناعي (Gemini AI).'
      );
      return;
    }

    setLoadingAnalytics(true);
    setAnalyticsError(null);
    try {
      const data = await reportService.getAnalyticsOverview();
      setAnalytics(data);
    } catch (err: any) {
      setAnalytics(null);
      setAnalyticsError(err?.message || 'فشل في تحميل التحليلات الإحصائية الذكية');
    } finally {
      setLoadingAnalytics(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'analytics' && !analytics && !loadingAnalytics && !analyticsError) {
      loadAnalytics();
    }
  }, [activeTab, analytics, loadingAnalytics, analyticsError, loadAnalytics]);

  return (
    <div className="space-y-6 [direction:rtl]">
      {/* الترويسة العلوية وأزرار التبديل بين التبويبات */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#1C4B33] tracking-tight">
            {isTeacher ? 'تقارير أداء حلقتي والتحليلات الذكية' : 'مركز التقارير والتحليلات الذكية'}
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 font-medium mt-1">
            {isTeacher
              ? `مؤشرات أداء طلاب ${user?.halaqahName || 'حلقتك'} والتقارير الشهرية الوصفية المعززة بالذكاء الاصطناعي (Gemini AI)`
              : 'مؤشرات أداء الحلقات والتقارير الشهرية الوصفية المعززة بالذكاء الاصطناعي (Gemini AI)'}
          </p>
        </div>

        {/* شريط التبديل بين التقارير والتحليلات */}
        <div className="flex items-center bg-[#FAF5EB] p-1 rounded-2xl border border-[#C28E5C]/35">
          <button
            type="button"
            onClick={() => setActiveTab('ai-reports')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'ai-reports'
                ? 'bg-[#1C4B33] text-white shadow-xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#C28E5C]" />
            <span>{isTeacher ? 'تقارير طلابي الذكية (AI)' : 'تقارير الأداء الذكية (AI)'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'analytics'
                ? 'bg-[#1C4B33] text-white shadow-xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#C28E5C]" />
            <span>{isTeacher ? 'تحليلات وإحصائيات حلقتي' : 'التحليلات والمؤشرات العامة'}</span>
          </button>
        </div>
      </div>

      {/* التبويب الأول: تقارير الأداء الذكية */}
      {activeTab === 'ai-reports' && (
        <div className="space-y-6">
          {/* بطاقة اختيار الطالب */}
          <StudentSelectorCard
            students={students}
            selectedStudentId={selectedStudentId}
            onSelectStudent={(id) => {
              setSelectedStudentId(id);
              setReportData(null);
            }}
            onGenerateReport={handleGenerateReport}
            isGenerating={isGenerating}
          />

          {/* شريط عرض الأخطاء */}
          {reportError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{reportError}</span>
              </div>
              <button
                type="button"
                onClick={() => handleGenerateReport(selectedStudentId, 'الشهر الحالي')}
                className="px-3 py-1 bg-white border border-rose-300 rounded-lg text-xs font-bold hover:bg-rose-100 transition-colors cursor-pointer"
              >
                إعادة المحاولة
              </button>
            </div>
          )}

          {/* الحالة الابتدائية قبل الضغط على زر التوليد */}
          {!reportData && !isGenerating && !reportError && (
            <div className="p-10 text-center bg-white rounded-3xl border border-stone-200/90 shadow-2xs">
              <div className="w-14 h-14 rounded-2xl bg-[#FAF5EB] border border-[#C28E5C]/35 flex items-center justify-center text-2xl mx-auto mb-3 shadow-2xs">
                📊✨
              </div>
              <h3 className="text-sm font-black text-[#1C4B33] mb-1">
                جاهز لتوليد التقرير الأكاديمي
              </h3>
              <p className="text-xs text-stone-600 font-medium max-w-md mx-auto">
                اختر الطالب المناسب من البطاقة أعلاه، ثم اضغط على زر <strong>«توليد التقرير التحليلي الشامل»</strong> لبدء فحص السجلات الحقيقية وصياغة التقرير عبر الذكاء الاصطناعي.
              </p>
            </div>
          )}

          {/* مؤشر التحميل أثناء الاستعلام من Gemini */}
          {isGenerating && !reportData && (
            <div className="p-12 text-center bg-white rounded-3xl border border-[#C28E5C]/30 shadow-xs">
              <Loader2 className="w-8 h-8 animate-spin text-[#1C4B33] mx-auto mb-3" />
              <h3 className="text-sm font-black text-[#1C4B33] mb-1">
                جاري توليد وصياغة التقرير الذكي بواسطة Gemini AI...
              </h3>
              <p className="text-xs text-stone-600 font-medium">
                يتم فحص سجلات التسميع الفعلية ومعدل الحضور والانضباط الواقعي للطالب
              </p>
            </div>
          )}

          {/* عرض التقرير المولّد */}
          {reportData && (
            <AiReportCard
              data={reportData}
              onRegenerate={() => handleGenerateReport(selectedStudentId, reportData.context.monthName || 'الشهر الحالي')}
              isGenerating={isGenerating}
            />
          )}
        </div>
      )}

      {/* التبويب الثاني: التحليلات والمؤشرات العامة بالذكاء الاصطناعي */}
      {activeTab === 'analytics' && (
        <div>
          {loadingAnalytics && (
            <div className="p-12 text-center bg-white rounded-3xl border border-stone-200 shadow-xs">
              <Loader2 className="w-8 h-8 animate-spin text-[#1C4B33] mx-auto mb-3" />
              <span className="text-xs text-stone-700 font-bold">
                جاري تحليل المؤشرات الإحصائية عبر Gemini AI...
              </span>
            </div>
          )}

          {analyticsError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{analyticsError}</span>
              </div>
              <button
                type="button"
                onClick={loadAnalytics}
                className="px-3 py-1 bg-white border border-rose-300 rounded-lg text-xs font-bold hover:bg-rose-100 transition-colors cursor-pointer"
              >
                إعادة التحميل
              </button>
            </div>
          )}

          {analytics && <AnalyticsOverviewView analytics={analytics} />}
        </div>
      )}
    </div>
  );
};
