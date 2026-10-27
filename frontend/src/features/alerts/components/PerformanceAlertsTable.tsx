'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  PerformanceAlertItem,
  AlertSeverity,
  AlertStatus,
  ALERT_SEVERITY_CONFIG,
  ALERT_STATUS_CONFIG,
  ALERT_TYPE_LABELS,
} from '../types/alert.types';
import { RemedialInterventionModal } from './RemedialInterventionModal';
import {
  ShieldAlert,
  Bot,
  Sparkles,
  ChevronRight,
  Pencil,
  GraduationCap,
  ExternalLink,
  Clock,
} from 'lucide-react';

interface PerformanceAlertsTableProps {
  alerts: PerformanceAlertItem[];
  canManage?: boolean;
  onAlertUpdated?: (updated: PerformanceAlertItem) => void;
}

export const PerformanceAlertsTable: React.FC<PerformanceAlertsTableProps> = ({
  alerts,
  canManage = true,
  onAlertUpdated,
}) => {
  const [selectedAlert, setSelectedAlert] = useState<PerformanceAlertItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleOpenIntervention = (alert: PerformanceAlertItem) => {
    setSelectedAlert(alert);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedAlert(null);
  };

  const handleModalSuccess = (updated: PerformanceAlertItem) => {
    setIsModalOpen(false);
    setSelectedAlert(null);
    onAlertUpdated?.(updated);
  };

  return (
    <>
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-extrabold select-none">
                <th className="py-3.5 px-4 text-right min-w-[180px]">الطالب والحلقة</th>
                <th className="py-3.5 px-3 min-w-[140px]">نوع التنبيه</th>
                <th className="py-3.5 px-3 min-w-[100px] text-center">الخطورة</th>
                <th className="py-3.5 px-3 min-w-[140px]">المؤشر الرقمي</th>
                <th className="py-3.5 px-3 min-w-[240px]">توصية التدخل (AI)</th>
                <th className="py-3.5 px-3 min-w-[110px] text-center">الحالة</th>
                <th className="py-3.5 px-3 min-w-[100px] text-center">التاريخ</th>
                <th className="py-3.5 px-4 text-center min-w-[110px]">الإجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {alerts.map((alert) => {
                const studentId = alert.student?._id || alert.student?.id;
                const studentName = alert.student?.user?.name || 'طالب';
                const halaqahName = alert.halaqah?.name || 'حلقة عامة';

                const severityCfg = ALERT_SEVERITY_CONFIG[alert.severity] || {
                  label: alert.severity,
                  bg: 'bg-rose-50',
                  text: 'text-rose-900',
                  badgeBg: 'bg-rose-600 text-white',
                };

                const statusCfg = ALERT_STATUS_CONFIG[alert.status] || {
                  label: alert.status,
                  bg: 'bg-slate-100',
                  text: 'text-slate-700',
                  border: 'border-slate-300',
                };

                const formattedDate = new Date(alert.createdAt).toLocaleDateString('ar-EG', {
                  month: 'short',
                  day: 'numeric',
                });

                return (
                  <tr
                    key={alert._id || alert.id}
                    className="hover:bg-slate-50/80 transition-colors group"
                  >
                    {/* Student & Halaqah */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-bayan-olive/10 text-bayan-olive flex items-center justify-center font-bold text-xs shrink-0">
                          {studentName.charAt(0)}
                        </div>
                        <div>
                          <div className="font-extrabold text-slate-900 group-hover:text-bayan-olive transition-colors flex items-center gap-1.5">
                            {studentId ? (
                              <Link
                                href={`/dashboard/students/${studentId}`}
                                className="hover:underline flex items-center gap-1"
                              >
                                {studentName}
                                <ExternalLink className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-slate-400" />
                              </Link>
                            ) : (
                              <span>{studentName}</span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 font-medium block">
                            {halaqahName}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Alert Type */}
                    <td className="py-3 px-3">
                      <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold text-[11px] border border-slate-200/60">
                        {ALERT_TYPE_LABELS[alert.type] || alert.type}
                      </span>
                    </td>

                    {/* Severity Badge */}
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-black ${severityCfg.badgeBg}`}
                      >
                        {severityCfg.label}
                      </span>
                    </td>

                    {/* Trigger Metric */}
                    <td className="py-3 px-3">
                      {alert.triggerMetrics ? (
                        <div className="text-[11px] font-bold text-slate-700">
                          {alert.triggerMetrics.recentAverageScore !== undefined && (
                            <div>
                              <span className="text-rose-600 font-black">
                                {alert.triggerMetrics.recentAverageScore}%
                              </span>{' '}
                              <span className="text-slate-400 font-normal">متوسط التسميع</span>
                            </div>
                          )}
                          {alert.triggerMetrics.attendanceRate !== undefined && (
                            <div>
                              <span className="text-amber-600 font-black">
                                {alert.triggerMetrics.attendanceRate}%
                              </span>{' '}
                              <span className="text-slate-400 font-normal">نسبة الحضور</span>
                            </div>
                          )}
                          {alert.triggerMetrics.consecutiveAbsences !== undefined && (
                            <div className="text-[10px] text-rose-600">
                              غياب متتالي: {alert.triggerMetrics.consecutiveAbsences} أيام
                            </div>
                          )}
                          {alert.triggerMetrics.failedSessionsCount !== undefined && (
                            <div className="text-[10px] text-amber-700">
                              جلسات متعثرة: {alert.triggerMetrics.failedSessionsCount}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">—</span>
                      )}
                    </td>

                    {/* AI Remedial Recommendation */}
                    <td className="py-3 px-3">
                      {alert.aiRecommendedAction ? (
                        <div className="max-w-xs">
                          <div className="flex items-center gap-1 text-[11px] font-bold text-slate-900 line-clamp-1">
                            <Sparkles className="w-3 h-3 text-bayan-gold-600 shrink-0" />
                            <span>{alert.aiRecommendedAction.remedialFocus}</span>
                          </div>
                          {alert.aiRecommendedAction.pedagogicalAction && (
                            <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">
                              {alert.aiRecommendedAction.pedagogicalAction}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">قيد التحليل الآلي</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                      >
                        {statusCfg.label}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="py-3 px-3 text-center text-slate-400 font-medium text-[11px] whitespace-nowrap">
                      {formattedDate}
                    </td>

                    {/* Action */}
                    <td className="py-3 px-4 text-center">
                      {canManage ? (
                        <button
                          type="button"
                          onClick={() => handleOpenIntervention(alert)}
                          className="px-3 py-1.5 rounded-xl bg-bayan-olive/10 hover:bg-bayan-olive text-bayan-olive hover:text-white font-extrabold text-[11px] transition-all cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>توثيق التدخل</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenIntervention(alert)}
                          className="px-2.5 py-1 text-slate-500 hover:text-slate-800 text-[11px] font-bold cursor-pointer"
                        >
                          التفاصيل
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Remedial Intervention Modal */}
      {selectedAlert && (
        <RemedialInterventionModal
          alert={selectedAlert}
          isOpen={isModalOpen}
          onClose={handleModalClose}
          onSuccess={handleModalSuccess}
        />
      )}
    </>
  );
};
