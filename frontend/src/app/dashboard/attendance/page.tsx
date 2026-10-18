import React, { Suspense } from 'react';
import { Metadata } from 'next';
import { AttendanceView } from '@/features/attendance';
import { Loader2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'سجل الحضور والغياب | بَيَان',
  description: 'نظام الحضور والغياب الذكي وضبط الانضباط في الحلقات القرآنية',
};

export default function AttendancePage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#1C4B33]" />
          <span className="text-xs font-bold text-slate-500">جاري تهيئة كشف الحضور...</span>
        </div>
      }
    >
      <AttendanceView />
    </Suspense>
  );
}
