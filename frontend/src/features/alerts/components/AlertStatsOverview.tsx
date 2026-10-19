'use client';

import React from 'react';
import { AlertStatsOverviewData } from '../types/alert.types';
import {
  ShieldAlert,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Clock,
} from 'lucide-react';

interface AlertStatsOverviewProps {
  stats: AlertStatsOverviewData;
  isLoading?: boolean;
}

export const AlertStatsOverview: React.FC<AlertStatsOverviewProps> = ({
  stats,
  isLoading = false,
}) => {
  const cards = [
    {
      title: 'إجمالي التنبيهات النشطة',
      value: stats.totalActive,
      desc: 'حالات تتطلب متابعة وتدخلاً',
      icon: AlertCircle,
      bg: 'bg-rose-50',
      border: 'border-rose-200',
      iconColor: 'text-rose-600',
      textColor: 'text-rose-950',
    },
    {
      title: 'إنذارات حرجة جداً',
      value: stats.criticalCount,
      desc: 'انقطاع تام أو هبوط متكرر',
      icon: ShieldAlert,
      bg: 'bg-red-50',
      border: 'border-red-200',
      iconColor: 'text-red-600',
      textColor: 'text-red-950',
    },
    {
      title: 'مرتفعة الخطورة',
      value: stats.highCount,
      desc: 'تراجع مستمر بحاجة لتعديل خطة',
      icon: AlertTriangle,
      bg: 'bg-orange-50',
      border: 'border-orange-200',
      iconColor: 'text-orange-600',
      textColor: 'text-orange-950',
    },
    {
      title: 'تدخلات علاجية مكتملة',
      value: stats.resolvedCount,
      desc: 'تم توثيق حلها وتداركها',
      icon: CheckCircle2,
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      iconColor: 'text-emerald-600',
      textColor: 'text-emerald-950',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.title}
            className={`p-5 rounded-3xl border bg-white shadow-2xs space-y-2 transition-all hover:shadow-xs`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">{c.title}</span>
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center border ${c.bg} ${c.border} ${c.iconColor}`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <span className={`text-2xl font-black font-mono ${c.textColor}`}>
                {isLoading ? '...' : c.value}
              </span>
            </div>

            <span className="text-[11px] text-slate-400 font-medium block">
              {c.desc}
            </span>
          </div>
        );
      })}
    </div>
  );
};
