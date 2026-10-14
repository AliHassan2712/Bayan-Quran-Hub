'use client';

import React from 'react';
import { AlertTriangle, ChevronLeft, ArrowRight, ShieldAlert } from 'lucide-react';

export const EarlyWarningWidget: React.FC = () => {
  const alerts = [
    {
      id: '1',
      studentName: 'عمر خالد',
      halaqahName: 'حلقة الإتقان (الشيخ أحمد)',
      issue: 'تكرار تعثر في سورة النبأ (رسوبان متتاليان)',
      severity: 'high',
      time: 'اليوم • 04:30 م',
    },
    {
      id: '2',
      studentName: 'ياسين محمود',
      halaqahName: 'حلقة النور (الشيخ بلال)',
      issue: 'غياب 3 أيام متتالية دون إذن مسبق',
      severity: 'medium',
      time: 'أمس • 05:15 م',
    },
    {
      id: '3',
      studentName: 'عبدالرحمن طارق',
      halaqahName: 'حلقة جزء تبارك',
      issue: 'ارتفاع معدل أخطاء التجويد في أحكام الميم الساكنة',
      severity: 'low',
      time: 'منذ يومين',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900 leading-tight">
              محرك الإنذار المبكر
            </h3>
            <span className="text-[10px] text-slate-400">رصد تلقائي للتعثر القرآني</span>
          </div>
        </div>

        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
          3 تنبيهات نشطة
        </span>
      </div>

      <div className="mt-3 space-y-2.5">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className="p-3 rounded-xl border border-slate-100 hover:border-amber-200 hover:bg-amber-50/30 transition-all text-right"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">{alert.studentName}</span>
              <span
                className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                  alert.severity === 'high'
                    ? 'bg-rose-100 text-rose-800'
                    : alert.severity === 'medium'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {alert.severity === 'high' ? 'عالي الخطورة' : alert.severity === 'medium' ? 'متوسط' : 'ملاحظة'}
              </span>
            </div>

            <p className="text-[11px] text-slate-600 mt-1 font-medium">{alert.issue}</p>

            <div className="flex items-center justify-between mt-2 pt-1 text-[10px] text-slate-400 border-t border-slate-50">
              <span>{alert.halaqahName}</span>
              <span className="text-bayan-olive-800 font-bold hover:underline cursor-pointer flex items-center gap-0.5">
                خطة علاجية
                <ChevronLeft className="w-3 h-3" />
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
