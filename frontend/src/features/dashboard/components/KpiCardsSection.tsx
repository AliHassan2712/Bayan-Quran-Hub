'use client';

import React from 'react';
import { GraduationCap, BookOpen, Sparkles } from 'lucide-react';

interface KpiCardsSectionProps {
  totalUsersCount?: number;
}

export const KpiCardsSection: React.FC<KpiCardsSectionProps> = ({
  totalUsersCount = 6,
}) => {
  const cards = [
    {
      title: 'إجمالي طلاب المركز',
      value: '148',
      description: 'موزعون على 12 حلقة قرآنية',
      badge: 'منتظم',
      icon: GraduationCap,
    },
    {
      title: 'الحلقات النشطة اليوم',
      value: '12',
      description: 'فترتا العصر والمغرب',
      badge: 'مباشر',
      icon: BookOpen,
    },
    {
      title: 'معدل الإتقان الأسبوعي',
      value: '96.4%',
      description: 'بناءً على 310 جلسات تسميع',
      badge: 'ممتاز',
      icon: Sparkles,
    },
  ];

  return (
    <section aria-label="المؤشرات العامة" className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {cards.map((c, idx) => {
        const Icon = c.icon;

        return (
          <div
            key={idx}
            className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{c.title}</span>
              <div className="w-8 h-8 rounded-lg bg-bayan-olive-50 text-bayan-olive-800 flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
                {c.value}
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                {c.badge}
              </span>
            </div>

            <p className="text-xs text-slate-400 font-normal pt-1 border-t border-slate-50">
              {c.description}
            </p>
          </div>
        );
      })}
    </section>
  );
};
