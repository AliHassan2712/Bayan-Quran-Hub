'use client';

import React from 'react';
import { Award, CheckCircle2, Sparkles } from 'lucide-react';

export const MasteryProgressWidget: React.FC = () => {
  const parts = [
    { title: 'جزء عم (الجزء 30)', percent: 94, students: 48, status: 'متقدم' },
    { title: 'جزء تبارك (الجزء 29)', percent: 82, students: 36, status: 'مستمر' },
    { title: 'جزء قد سمع (الجزء 28)', percent: 65, students: 28, status: 'جيد' },
    { title: 'سورة البقرة وآل عمران', percent: 45, students: 18, status: 'مكثف' },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900 leading-tight">
              مؤشرات إتقان المصحف
            </h3>
            <span className="text-[10px] text-slate-400">توزيع حفظ الأجزاء في المركز</span>
          </div>
        </div>

        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
          <Sparkles className="w-3 h-3" />
          متوسط 76%
        </span>
      </div>

      <div className="mt-4 space-y-3.5">
        {parts.map((p, idx) => (
          <div key={idx} className="space-y-1.5 text-right">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 text-[11px]">{p.title}</span>
              <span className="font-mono font-bold text-bayan-olive-900 text-xs">
                {p.percent}%
              </span>
            </div>

            {/* Progress Bar Container */}
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-l from-bayan-olive-800 to-bayan-gold-500 rounded-full transition-all duration-500"
                style={{ width: `${p.percent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>{p.students} حافظاً مسجلاً</span>
              <span className="font-medium text-slate-500">{p.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
