import React, { Suspense } from 'react';
import { Metadata } from 'next';
import { PlansView } from '@/features/plans';
import { Loader2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'خطط الحفظ الأسبوعية التكيفية | بَيَان',
  description: 'إدارة واعتماد جداول وأوراد الحفظ والمراجعة الأسبوعية لطلاب الحلقات القرآنية',
};

export default function PlansPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#1C4B33]" />
          <span className="text-xs font-bold text-slate-500">جاري تهيئة جدول الخطط الأسبوعية...</span>
        </div>
      }
    >
      <PlansView />
    </Suspense>
  );
}
