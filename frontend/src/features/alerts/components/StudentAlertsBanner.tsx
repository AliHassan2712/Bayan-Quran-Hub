'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  PerformanceAlertItem,
  ALERT_SEVERITY_CONFIG,
  ALERT_TYPE_LABELS,
} from '../types/alert.types';
import { alertService } from '../services/alert.service';
import { ShieldAlert, AlertTriangle, ArrowRight, Bot } from 'lucide-react';

interface StudentAlertsBannerProps {
  studentId: string;
}

export const StudentAlertsBanner: React.FC<StudentAlertsBannerProps> = ({
  studentId,
}) => {
  const [alerts, setAlerts] = useState<PerformanceAlertItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!studentId) return;
    alertService
      .getStudentAlerts(studentId)
      .then((res) => setAlerts(res))
      .catch((err) => console.error('Failed to load student alerts:', err))
      .finally(() => setIsLoading(false));
  }, [studentId]);

  if (isLoading || alerts.length === 0) return null;

  const topAlert = alerts[0];
  const severityCfg = ALERT_SEVERITY_CONFIG[topAlert.severity] || {
    label: topAlert.severity,
    bg: 'bg-rose-50',
    text: 'text-rose-900',
    border: 'border-rose-300',
    badgeBg: 'bg-rose-600 text-white',
    iconColor: 'text-rose-600',
  };

  return (
    <div
      className={`p-4 sm:p-5 rounded-3xl border ${severityCfg.bg} ${severityCfg.border} flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-xs animate-in fade-in duration-300`}
    >
      <div className="flex items-start sm:items-center gap-3">
        <div
          className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 bg-white border ${severityCfg.border} ${severityCfg.iconColor} shadow-2xs`}
        >
          <ShieldAlert className="w-5 h-5" />
        </div>

        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-black ${severityCfg.badgeBg}`}
            >
              إنذار تعثر: {severityCfg.label}
            </span>
            <span className="text-xs font-black text-slate-900">
              {topAlert.title}
            </span>
            {alerts.length > 1 && (
              <span className="text-[10px] font-bold bg-white text-rose-700 px-2 py-0.5 rounded-md border border-rose-200">
                +{alerts.length - 1} إنذارات إضافية
              </span>
            )}
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            {topAlert.description}
          </p>

          {topAlert.aiRecommendedAction?.remedialFocus && (
            <p className="text-[11px] font-bold text-amber-900 flex items-center gap-1 pt-0.5">
              <Bot className="w-3.5 h-3.5 text-emerald-700" />
              <span>إجراء الـ AI المقترح: {topAlert.aiRecommendedAction.remedialFocus}</span>
            </p>
          )}
        </div>
      </div>

      <Link
        href="/dashboard/alerts"
        className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-extrabold text-xs shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap self-end md:self-center"
      >
        <span>صندوق الإنذارات والتدخل</span>
        <ArrowRight className="w-3.5 h-3.5 rotate-180" />
      </Link>
    </div>
  );
};
