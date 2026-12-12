'use client';

import React, { useEffect } from 'react';
import { X, Printer, CheckCircle, BookOpen, ShieldCheck } from 'lucide-react';
import {
  FinancialTransactionItem,
  TransactionType,
  INCOME_CATEGORY_LABELS,
  EXPENSE_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../types/finance.types';

interface PrintableVoucherModalProps {
  transaction: FinancialTransactionItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export const PrintableVoucherModal: React.FC<PrintableVoucherModalProps> = ({
  transaction,
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !transaction) return null;

  const isIncome = transaction.type === TransactionType.INCOME;
  const voucherTitle = isIncome ? 'سَنَدُ قَبْضِ تَبَرُّعٍ وَدَعْمٍ قُرْآنِيّ' : 'سَنَدُ صَرْفٍ وَإِكْرَامِيَّةِ حَلَقَة';
  const categoryLabel = isIncome
    ? transaction.incomeCategory
      ? INCOME_CATEGORY_LABELS[transaction.incomeCategory]
      : 'تبرع عام'
    : transaction.expenseCategory
    ? EXPENSE_CATEGORY_LABELS[transaction.expenseCategory]
    : 'مصروف تشغيلي';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden [direction:rtl] print:shadow-none print:border-none"
      >
        {/* شريط التحكم العلوي للنافذة (مخفي عند الطباعة) */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h3 className="text-sm font-black text-slate-800">
              معاينة السند المالي الرسمي للطباعة
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-bayan-olive-900 text-white text-xs font-bold hover:bg-bayan-olive-800 shadow-xs cursor-pointer transition-colors"
            >
              <Printer className="w-4 h-4 text-bayan-gold-400" />
              <span>طباعة السند الفوري</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* جسم السند القابل للطباعة */}
        <div className="p-8 sm:p-10 space-y-6 print:p-6" id="printable-voucher">
          {/* ترويسة السند */}
          <div className="flex items-center justify-between border-b-2 border-bayan-olive-900/20 pb-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-bayan-olive-900 text-bayan-gold-400 flex items-center justify-center shadow-xs">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-black text-bayan-olive-950 tracking-tight">
                  مَسْجِدُ وَمَرْكَزُ «بَيَان» لِتَعْلِيمِ القُرْآنِ الكَرِيم
                </h2>
                <p className="text-xs text-slate-500 font-bold">
                  الإدارة المالية وشؤون رعاية الحلقات والوقفيات
                </p>
              </div>
            </div>

            <div className="text-left font-mono">
              <span className="text-[11px] font-bold text-slate-400 block uppercase">
                رقم السند المعتمد
              </span>
              <span className="text-sm font-black text-bayan-olive-900 bg-bayan-gold-50 px-3 py-1 rounded-lg border border-bayan-gold-300/40 inline-block">
                {transaction.receiptNumber}
              </span>
            </div>
          </div>

          {/* شريط العنوان */}
          <div className="text-center py-2">
            <h1 className="text-lg font-black text-bayan-olive-950 inline-block px-6 py-1.5 rounded-full bg-slate-100 border border-slate-200">
              {voucherTitle}
            </h1>
            <p className="text-xs text-slate-500 font-semibold mt-1">
              التاريخ: {new Date(transaction.transactionDate).toLocaleDateString('ar-EG', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>

          {/* جدول الحقول والقيم الأساسية */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 space-y-3.5 text-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-200/70 pb-2.5">
              <span className="text-xs font-bold text-slate-500">
                {isIncome ? 'وصلنا من المحسن الكريم:' : 'صُرف للمستفيد الكريم:'}
              </span>
              <span className="font-black text-slate-900 text-base">
                {isIncome
                  ? transaction.donorName || 'فاعل خير'
                  : transaction.beneficiaryName || 'المستفيد من المصروف'}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-200/70 pb-2.5">
              <span className="text-xs font-bold text-slate-500">المبلغ المالي بالأرقام:</span>
              <span className="text-xl font-black text-bayan-olive-900">
                {transaction.amount.toLocaleString('ar-EG')}{' '}
                <span className="text-xs font-bold text-slate-600">شيكل فلسطيني</span>
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-200/70 pb-2.5">
              <span className="text-xs font-bold text-slate-500">تصنيف المعاملة:</span>
              <span className="font-bold text-slate-800 bg-white px-2.5 py-1 rounded-md border border-slate-200 text-xs">
                {categoryLabel}
              </span>
            </div>

            {transaction.targetHalaqah && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-200/70 pb-2.5">
                <span className="text-xs font-bold text-slate-500">الحلقة المستفيدة من الدعم:</span>
                <span className="font-bold text-bayan-olive-900 text-xs">
                  {transaction.targetHalaqah.name} ({transaction.targetHalaqah.level})
                </span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-200/70 pb-2.5">
              <span className="text-xs font-bold text-slate-500">طريقة الدفع / الاستلام:</span>
              <span className="font-bold text-slate-700 text-xs">
                {PAYMENT_METHOD_LABELS[transaction.paymentMethod] || 'نقدي'}
              </span>
            </div>

            <div className="pt-1">
              <span className="text-xs font-bold text-slate-500 block mb-1">البيان والغرض:</span>
              <p className="text-xs font-semibold text-slate-700 leading-relaxed bg-white p-3 rounded-xl border border-slate-200/80">
                {transaction.notes || 'دعم وتسيير حلقات تعليم القرآن الكريم بالمسجد وتكريم روادها.'}
              </p>
            </div>
          </div>

          {/* آية قرآنية أو حديث نبوي */}
          <div className="text-center py-2 px-4 rounded-xl bg-bayan-gold-50/70 border border-bayan-gold-300/40 text-bayan-olive-950 text-xs font-semibold">
            «خَيْرُكُمْ مَنْ تَعَلَّمَ القُرْآنَ وَعَلَّمَهُ» • جَزَاكُمُ اللَّهُ عَنَّا وَعَنْ أَهْلِ القُرْآنِ خَيْرَ الجَزَاء
          </div>

          {/* خانة التوقيعات والختم */}
          <div className="grid grid-cols-2 gap-8 pt-4 border-t border-slate-200 text-center">
            <div className="space-y-6">
              <span className="text-xs font-bold text-slate-500 block">
                توقيع المحاسب المالي
              </span>
              <div className="h-10 border-b border-dashed border-slate-300 flex items-center justify-center text-xs font-mono text-slate-400">
                {transaction.recordedBy?.name || 'محاسب المركز'}
              </div>
            </div>

            <div className="space-y-6">
              <span className="text-xs font-bold text-slate-500 block">
                اعتماد مشرف المركز / الإمام
              </span>
              <div className="h-10 border-b border-dashed border-slate-300 flex items-center justify-center text-xs font-mono text-slate-400">
                خاتم المسجد والاعتماد الرسمي
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
