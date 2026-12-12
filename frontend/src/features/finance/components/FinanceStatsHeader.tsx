'use client';

import React from 'react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Building2,
  PlusCircle,
  MinusCircle,
} from 'lucide-react';
import { FinanceOverviewData } from '../types/finance.types';

interface FinanceStatsHeaderProps {
  overview: FinanceOverviewData | null;
  onOpenDonationModal: () => void;
  onOpenExpenseModal: () => void;
}

export const FinanceStatsHeader: React.FC<FinanceStatsHeaderProps> = ({
  overview,
  onOpenDonationModal,
  onOpenExpenseModal,
}) => {
  const totalDonations = overview?.totalDonations || 0;
  const totalExpenses = overview?.totalExpenses || 0;
  const netBalance = overview?.netFundBalance || 0;
  const sponsoredCount = overview?.sponsoredHalaqatCount || 0;

  return (
    <div className="space-y-4">
      {/* شريط عنوان الإجراءات */}
      <div className="bg-gradient-to-r from-bayan-olive-950 via-bayan-olive-900 to-bayan-olive-800 rounded-3xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden border border-bayan-gold-500/20">
        <div className="absolute top-0 left-0 w-80 h-80 bg-bayan-gold-500/10 rounded-full blur-3xl -translate-x-20 -translate-y-20 pointer-events-none" />

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-bayan-gold-400 text-xs font-bold mb-3 border border-white/10">
              <Building2 className="w-3.5 h-3.5" />
              <span>مالية المسجد ورعاية حلقات القرآن الكريم</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              إدارة التبرعات والدعم وميزانيات الحلقات
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 font-medium mt-1.5 max-w-2xl leading-relaxed">
              تعليم القرآن الكريم بالمسجد مجاني لوجه الله؛ مهمة الإدارة المالية هي توثيق التبرعات والوقفيات، وإصدار سندات القبض، وتوزيع المخصصات وتغطية تكاليف الحلقات وإكراميات المحفظين.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={onOpenDonationModal}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-bayan-gold-500 text-bayan-olive-950 text-sm font-black shadow-md hover:bg-bayan-gold-400 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-bayan-olive-950" />
              <span>إصدار سند تبرع جديد</span>
            </button>

            <button
              type="button"
              onClick={onOpenExpenseModal}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white/10 border border-white/20 text-white text-sm font-black hover:bg-white/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
            >
              <MinusCircle className="w-4 h-4 text-rose-400" />
              <span>تسجيل مصروف / إكرامية</span>
            </button>
          </div>
        </div>
      </div>

      {/* شبكة بطاقات مؤشرات الأداء */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. صافي رصيد الصندوق */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500">رصيد صندوق الحلقات المتاح</span>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              netBalance >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
            }`}>
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight">
            {netBalance.toLocaleString('ar-EG')} <span className="text-xs font-bold text-slate-400">شيكل</span>
          </div>
          <p className="text-[11px] text-slate-400 font-semibold mt-1">
            السيولة النقدية المتاحة حالياً لدعم الحلقات
          </p>
        </div>

        {/* 2. إجمالي التبرعات المستلمة */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500">إجمالي التبرعات والوقفيات</span>
            <div className="w-10 h-10 rounded-xl bg-bayan-olive-50 text-bayan-olive-800 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-bayan-olive-700" />
            </div>
          </div>
          <div className="text-2xl font-black text-bayan-olive-950 tracking-tight">
            {totalDonations.toLocaleString('ar-EG')} <span className="text-xs font-bold text-slate-400">شيكل</span>
          </div>
          <p className="text-[11px] text-slate-400 font-semibold mt-1">
            إجمالي {overview?.donationsCount || 0} سند تبرع ودعم موثق
          </p>
        </div>

        {/* 3. إجمالي المصروفات المنفقة */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500">إجمالي المنصرف على الحلقات</span>
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-rose-600 tracking-tight">
            {totalExpenses.toLocaleString('ar-EG')} <span className="text-xs font-bold text-slate-400">شيكل</span>
          </div>
          <p className="text-[11px] text-slate-400 font-semibold mt-1">
            مكافآت محفظين، جوائز، ضيافة وتجهيزات
          </p>
        </div>

        {/* 4. عدد الحلقات المكفولة */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500">الحلقات المشمولة بالرعاية</span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight">
            {sponsoredCount} <span className="text-xs font-bold text-slate-400">حلقات</span>
          </div>
          <p className="text-[11px] text-slate-400 font-semibold mt-1">
            حلقات تحظى بكفالات وتغطية ميزانية مخصصة
          </p>
        </div>
      </div>
    </div>
  );
};
