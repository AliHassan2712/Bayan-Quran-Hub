'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  PerformanceAlertItem,
  ALERT_SEVERITY_CONFIG,
  ALERT_STATUS_CONFIG,
  ALERT_TYPE_LABELS,
  AlertStatus,
} from '../types/alert.types';
import { RemedialInterventionModal } from './RemedialInterventionModal';
import {
  AlertTriangle,
  ShieldAlert,
  Bot,
  Sparkles,
  User,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  MessageSquareQuote,
  Pencil,
  GraduationCap,
} from 'lucide-react';

interface AlertCardProps {
  alert: PerformanceAlertItem;
  canManage?: boolean;
  onAlertUpdated?: (updated: PerformanceAlertItem) => void;
}

export const AlertCard: React.FC<AlertCardProps> = ({
  alert,
  canManage = true,
  onAlertUpdated,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const severityCfg = ALERT_SEVERITY_CONFIG[alert.severity] || {
    label: alert.severity,
    bg: 'bg-rose-50',
    text: 'text-rose-900',
    border: 'border-rose-300',
    badgeBg: 'bg-rose-600 text-white',
    iconColor: 'text-rose-600',
  };

  const statusCfg = ALERT_STATUS_CONFIG[alert.status] || {
    label: alert.status,
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-300',
  };

  const studentId = alert.student?._id || alert.student?.id;
  const studentName = alert.student?.user?.name || 'طالب';
  const halaqahName = alert.halaqah?.name || 'حلقة قرآنية';

  const formattedDate = new Date(alert.createdAt).toLocaleDateString('ar-EG', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <>
      <div
        className={`rounded-3xl border bg-white overflow-hidden transition-all shadow-2xs hover:shadow-sm ${
          alert.status === AlertStatus.RESOLVED ? 'opacity-85 border-slate-200' : severityCfg.border
        }`}
      >
        {/* بطاقة الترويسة العلوية */}
        <div className={`p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-slate-100 ${severityCfg.bg}/40`}>
          <div className="flex items-start sm:items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border ${severityCfg.bg} ${severityCfg.border} ${severityCfg.iconColor} shadow-2xs`}>
              <ShieldAlert className="w-5 h-5" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-lg text-xs font-black ${severityCfg.badgeBg}`}>
                  {severityCfg.label}
                </span>

                <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}>
                  {statusCfg.label}
                </span>

                <span className="text-[11px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                  {ALERT_TYPE_LABELS[alert.type] || alert.type}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-500 font-medium">
                {studentId ? (
                  <Link
                    href={`/dashboard/students/${studentId}`}
                    className="font-black text-slate-800 hover:text-bayan-olive transition-colors flex items-center gap-1"
                  >
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>{studentName}</span>
                  </Link>
                ) : (
                  <span className="font-bold text-slate-800">{studentName}</span>
                )}

                <span className="text-slate-300">•</span>
                <span className="flex items-center gap-1 text-slate-600">
                  <BookOpen className="w-3.5 h-3.5 text-[#1C4B33]" />
                  <span>{halaqahName}</span>
                </span>

                <span className="text-slate-300">•</span>
                <span className="flex items-center gap-1 text-slate-400">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{formattedDate}</span>
                </span>
              </div>
            </div>
          </div>

          {/* زر الإجراء السريع */}
          {canManage && (
            <div className="flex items-center gap-2 w-full md:w-auto justify-end">
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-extrabold text-xs shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5 text-slate-500" />
                <span>توثيق الإجراء العلاجي</span>
              </button>
            </div>
          )}
        </div>

        {/* محتوى البطاقة */}
        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <h4 className="text-sm font-black text-slate-900">{alert.title}</h4>
            <p className="text-xs text-slate-600 leading-relaxed">{alert.description}</p>
          </div>

          {/* شارات المقاييس */}
          {alert.triggerMetrics && (
            <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
              {alert.triggerMetrics.consecutiveAbsences !== undefined &&
                alert.triggerMetrics.consecutiveAbsences > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 font-bold">
                    ⚠️ {alert.triggerMetrics.consecutiveAbsences} جلسات غياب متتالية
                  </span>
                )}
              {alert.triggerMetrics.recentAverageScore !== undefined && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                  📊 متوسط التسميع الأخير: {alert.triggerMetrics.recentAverageScore}%
                </span>
              )}
              {alert.triggerMetrics.failedSessionsCount !== undefined &&
                alert.triggerMetrics.failedSessionsCount > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 font-bold">
                    ❌ رسوب في {alert.triggerMetrics.failedSessionsCount} جلسات
                  </span>
                )}
              {alert.triggerMetrics.missedTargetsCount !== undefined &&
                alert.triggerMetrics.missedTargetsCount > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-orange-50 text-orange-800 border border-orange-200 font-bold">
                    📅 {alert.triggerMetrics.missedTargetsCount} أوراد فائتة
                  </span>
                )}
              {alert.triggerMetrics.daysSinceLastRecitation !== undefined &&
                alert.triggerMetrics.daysSinceLastRecitation > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 font-bold">
                    ⏳ انقطاع منذ {alert.triggerMetrics.daysSinceLastRecitation} يوماً
                  </span>
                )}
            </div>
          )}

          {/* بطاقة الإجراء العلاجي الموصى به بالذكاء الاصطناعي */}
          {alert.aiRecommendedAction && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50/50 to-amber-50 border border-amber-200/90 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-black text-amber-950 flex items-center gap-1.5">
                  <Bot className="w-4 h-4 text-emerald-700" />
                  <span>التدخل العلاجي المقترح من الذكاء الاصطناعي:</span>
                </span>
                <span className="text-[10px] bg-white text-amber-900 px-2 py-0.5 rounded font-bold border border-amber-200">
                  {alert.aiRecommendedAction.remedialFocus}
                </span>
              </div>

              {alert.aiRecommendedAction.pedagogicalAction && (
                <p className="text-slate-700 leading-relaxed font-medium">
                  {alert.aiRecommendedAction.pedagogicalAction}
                </p>
              )}

              {/* نصيحة إضافية قابلة للتوسيع من الذكاء الاصطناعي */}
              {isExpanded && (
                <div className="pt-2 border-t border-amber-200/80 space-y-2 animate-in fade-in duration-200">
                  {alert.aiRecommendedAction.parentNotificationAdvice && (
                    <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200/80">
                      <span className="font-bold text-amber-900 block mb-0.5">رسالة التنسيق لولي الأمر:</span>
                      <p className="text-slate-700">{alert.aiRecommendedAction.parentNotificationAdvice}</p>
                    </div>
                  )}

                  {alert.aiRecommendedAction.suggestedPlanAdjustment && (
                    <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200/80">
                      <span className="font-bold text-[#1C4B33] block mb-0.5">تعديل الخطة المقترح:</span>
                      <p className="text-slate-700">{alert.aiRecommendedAction.suggestedPlanAdjustment}</p>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                className="text-[11px] font-bold text-amber-900 hover:text-amber-950 flex items-center gap-1 cursor-pointer pt-1"
              >
                <span>{isExpanded ? 'طي تفاصيل التوجيه' : 'عرض رسالة ولي الأمر وتعديل الخطة المقترح'}</span>
                {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            </div>
          )}

          {/* ملاحظات المعالجة في حال الحل */}
          {alert.status === AlertStatus.RESOLVED && alert.resolutionNotes && (
            <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-xs space-y-1">
              <span className="font-bold text-emerald-950 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>الإجراء العلاجي المتخذ والموثق:</span>
              </span>
              <p className="text-slate-700">{alert.resolutionNotes}</p>
              {alert.resolvedBy && (
                <span className="text-[10px] text-slate-400 block pt-1">
                  المشرف المعالج: {alert.resolvedBy.name}
                </span>
              )}
            </div>
          )}

          {/* روابط تذييل البطاقة */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            {studentId && (
              <div className="flex items-center gap-3">
                <Link
                  href={`/dashboard/students/${studentId}`}
                  className="font-bold text-bayan-olive hover:text-bayan-olive-900 transition-colors flex items-center gap-1"
                >
                  <span>الملف الأكاديمي للطالب</span>
                  <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                </Link>

                <Link
                  href={`/dashboard/plans?halaqahId=${alert.halaqah?.id || ''}`}
                  className="font-bold text-slate-600 hover:text-slate-900 transition-colors"
                >
                  تعديل خطة الحفظ بالـ AI
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* النافذة المنبثقة */}
      {isModalOpen && (
        <RemedialInterventionModal
          alert={alert}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={(updated) => {
            if (onAlertUpdated) onAlertUpdated(updated);
          }}
        />
      )}
    </>
  );
};
