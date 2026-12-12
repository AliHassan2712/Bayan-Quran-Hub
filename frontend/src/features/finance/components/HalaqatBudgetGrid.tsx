'use client';

import React from 'react';
import {
  Building2,
  Users,
  Wallet,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  PlusCircle,
  MinusCircle,
} from 'lucide-react';
import { HalaqahBudgetItem } from '../types/finance.types';

interface HalaqatBudgetGridProps {
  budgets: HalaqahBudgetItem[];
  onSponsorHalaqah: (halaqahId: string) => void;
  onSpendHalaqah: (halaqahId: string) => void;
}

export const HalaqatBudgetGrid: React.FC<HalaqatBudgetGridProps> = ({
  budgets,
  onSponsorHalaqah,
  onSpendHalaqah,
}) => {
  return (
    <div className="space-y-4">
      {/* ملاحظة تمهيدية */}
      <div className="bg-[#FAF5EB] rounded-2xl p-4 border border-bayan-gold-400/30 flex items-start gap-3 text-xs">
        <Building2 className="w-5 h-5 text-bayan-olive-900 shrink-0 mt-0.5" />
        <div>
          <h4 className="font-bold text-bayan-olive-950">
            ميزانيات الحلقات وتوزيع تكاليف التشغيل والدعم القرآني
          </h4>
          <p className="text-slate-600 font-medium mt-0.5 leading-relaxed">
            توضح هذه البطاقات إجمالي التبرعات والكفالات المخصصة لكل حلقة قرآنية في المسجد مقابل ما أُنفق عليها من مكافآت للمحفّظ، وجوائز تكريمية للطلاب، ومستلزمات وضيافة، لمساعدة المحاسب والمدير على تحقيق العدالة في توزيع الدعم الخيري.
          </p>
        </div>
      </div>

      {/* شبكة البطاقات */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {budgets.map((b) => {
          const isSurplus = b.netBalance >= 0;

          return (
            <div
              key={b.halaqahId}
              className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all p-5 flex flex-col justify-between"
            >
              <div>
                {/* الترويسة: عنوان الحلقة والمستوى */}
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-black text-slate-900 tracking-tight leading-snug">
                      {b.halaqahName}
                    </h3>
                    <p className="text-[11px] text-bayan-olive-700 font-bold mt-0.5">
                      {b.level}
                    </p>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 ${
                      isSurplus
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                        : 'bg-rose-50 text-rose-700 border border-rose-200/60'
                    }`}
                  >
                    {isSurplus ? 'فائض مالي متاح' : 'بحاجة لدعم وكفالة'}
                  </span>
                </div>

                {/* معلومات المعلم والسعة الاستيعابية */}
                <div className="py-3 space-y-1.5 text-xs text-slate-600 border-b border-slate-100 font-semibold">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">المحفّظ المشرف:</span>
                    <span className="font-bold text-slate-800">{b.teacherName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">عدد الطلاب المسجلين:</span>
                    <span className="font-bold text-slate-800">
                      {b.enrolledStudents} من أصل {b.capacity} طالب
                    </span>
                  </div>
                </div>

                {/* أرقام الملخص المالي */}
                <div className="py-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-bold flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                      <span>الكفالات والتبرعات الواردة:</span>
                    </span>
                    <span className="font-black text-emerald-700 text-sm">
                      {b.totalDonationsReceived.toLocaleString('ar-EG')}{' '}
                      <span className="text-[10px] text-slate-500 font-bold">شيكل</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-bold flex items-center gap-1.5">
                      <TrendingDown className="w-3.5 h-3.5 text-rose-600" />
                      <span>المصروفات المنفقة عليها:</span>
                    </span>
                    <span className="font-black text-rose-600 text-sm">
                      {b.totalExpensesSpent.toLocaleString('ar-EG')}{' '}
                      <span className="text-[10px] text-slate-500 font-bold">شيكل</span>
                    </span>
                  </div>

                  {/* شارة صافي الرصيد */}
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between mt-2">
                    <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                      <Wallet className="w-4 h-4 text-slate-500" />
                      <span>الرصيد المتبقي للحلقة:</span>
                    </span>
                    <span
                      className={`text-base font-black ${
                        isSurplus ? 'text-bayan-olive-950' : 'text-rose-700'
                      }`}
                    >
                      {b.netBalance.toLocaleString('ar-EG')}{' '}
                      <span className="text-[11px] font-bold text-slate-500">شيكل</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* أزرار الإجراءات */}
              <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSponsorHalaqah(b.halaqahId)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-bayan-gold-50 hover:bg-bayan-gold-100 text-bayan-olive-950 text-xs font-bold border border-bayan-gold-300/40 transition-colors cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-bayan-gold-600" />
                  <span>كفالة الحلقة</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSpendHalaqah(b.halaqahId)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 text-xs font-bold border border-slate-200/60 transition-colors cursor-pointer"
                >
                  <MinusCircle className="w-3.5 h-3.5 text-rose-500" />
                  <span>صرف نفقة</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
