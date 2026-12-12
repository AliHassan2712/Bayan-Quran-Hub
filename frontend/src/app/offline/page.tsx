'use client';

import React from 'react';
import Link from 'next/link';
import { WifiOff, RotateCcw, BookOpen, Sparkles } from 'lucide-react';
import { APP_ROUTES } from '@/shared';

export default function OfflinePage() {
  const handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4 [direction:rtl] font-sans antialiased">
      <div className="max-w-md w-full bg-white rounded-3xl border border-stone-200/90 p-8 shadow-xs text-center space-y-6">
        {/* أيقونة عدم الاتصال المتحركة */}
        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-700 flex items-center justify-center mx-auto shadow-2xs">
          <WifiOff className="w-8 h-8" />
        </div>

        {/* التفاصيل النصية */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200/60 inline-block">
            وضع عدم الاتصال
          </span>
          <h1 className="text-xl font-black text-stone-900 tracking-tight">
            أنت غير متصل بالإنترنت حالياً
          </h1>
          <p className="text-xs text-stone-600 leading-relaxed">
            تم حفظ صفحات المصحف ووردك القرآني السابق في ذاكرة جهازك. يمكنك متابعة القراءة والمراجعة، وستتم مزامنة أي بيانات جديدة فور عودة الاتصال.
          </p>
        </div>

        {/* عناصر التحكم بالإجراءات */}
        <div className="space-y-3 pt-2">
          <button
            onClick={handleReload}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1C4B33] text-white text-xs font-bold hover:bg-[#153a27] transition-all shadow-xs cursor-pointer active:scale-[0.98]"
          >
            <RotateCcw className="w-4 h-4 text-[#C28E5C]" />
            <span>إعادة محاولة الاتصال</span>
          </button>

          <Link
            href={APP_ROUTES.STUDENT_PORTAL}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-stone-50 border border-stone-200 text-stone-700 text-xs font-semibold hover:bg-stone-100 transition-all cursor-pointer active:scale-[0.98]"
          >
            <Sparkles className="w-4 h-4 text-[#C28E5C]" />
            <span>متابعة الورد في روضة القرآن</span>
          </Link>
        </div>

        {/* توقيع العلامة التجارية */}
        <div className="pt-2 border-t border-stone-100 flex items-center justify-center gap-2 text-[10px] text-stone-400">
          <BookOpen className="w-3.5 h-3.5 text-[#C28E5C]" />
          <span>مَنَصَّةُ بَيَان — وُضُوحُ المُتَابَعَةِ وَإِتْقَانُ التِّلَاوَةِ</span>
        </div>
      </div>
    </div>
  );
}
