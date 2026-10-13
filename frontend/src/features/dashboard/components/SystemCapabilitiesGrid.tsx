'use client';

import React from 'react';
import { Calendar, Award, Sparkles } from 'lucide-react';
import { Card } from '@/shared';

export const SystemCapabilitiesGrid: React.FC = () => {
  return (
    <section aria-label="القدرات التشغيلية للمنصة" className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Card>
        <div className="w-8 h-8 rounded-lg bg-bayan-olive-50 text-bayan-olive-800 flex items-center justify-center mb-3">
          <Calendar className="w-4 h-4" aria-hidden="true" />
        </div>
        <h3 className="font-bold text-slate-900 text-sm mb-1">جلسة اليوم والحلقات</h3>
        <p className="text-xs text-slate-500 leading-normal">
          جداول الحلقات المباشرة، خطط الحفظ، وجلسات التسميع المعتمدة في النظام.
        </p>
      </Card>

      <Card>
        <div className="w-8 h-8 rounded-lg bg-bayan-gold-50 text-bayan-gold-600 flex items-center justify-center mb-3">
          <Award className="w-4 h-4" aria-hidden="true" />
        </div>
        <h3 className="font-bold text-slate-900 text-sm mb-1">نسبة الإتقان والمتابعة</h3>
        <p className="text-xs text-slate-500 leading-normal">
          مؤشرات الإتقان التراكمية، درجات التقييم، وتصنيف الأخطاء والتجويد.
        </p>
      </Card>

      <Card>
        <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
        </div>
        <h3 className="font-bold text-slate-900 text-sm mb-1">الإنذار المبكر والتوجيه الذكي</h3>
        <p className="text-xs text-slate-500 leading-normal">
          خوارزميات رصد التعثر الدراسي وتوليد الخطط الأسبوعية التكيفية بالذكاء الاصطناعي.
        </p>
      </Card>
    </section>
  );
};
