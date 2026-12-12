'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  Printer,
  TrendingUp,
  TrendingDown,
  Building2,
  Calendar,
  Filter,
  Download,
} from 'lucide-react';
import { exportToCsv } from '@/shared/utils/csvExport';
import {
  FinancialTransactionItem,
  TransactionType,
  INCOME_CATEGORY_LABELS,
  EXPENSE_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../types/finance.types';

interface TransactionsTableProps {
  transactions: FinancialTransactionItem[];
  halaqat: Array<{ id: string; name: string }>;
  onSelectVoucher: (tx: FinancialTransactionItem) => void;
}

export const TransactionsTable: React.FC<TransactionsTableProps> = ({
  transactions,
  halaqat,
  onSelectVoucher,
}) => {
  const [filterType, setFilterType] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');
  const [selectedHalaqahId, setSelectedHalaqahId] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      // مُرشّح نوع المعاملة
      if (filterType !== 'ALL' && tx.type !== filterType) return false;

      // مُرشّح الحلقة
      if (selectedHalaqahId !== 'ALL') {
        if (!tx.targetHalaqah || tx.targetHalaqah._id !== selectedHalaqahId) {
          return false;
        }
      }

      // عبارة البحث
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const receiptMatch = tx.receiptNumber.toLowerCase().includes(q);
        const donorMatch = tx.donorName?.toLowerCase().includes(q);
        const beneficiaryMatch = tx.beneficiaryName?.toLowerCase().includes(q);
        const notesMatch = tx.notes?.toLowerCase().includes(q);
        return receiptMatch || donorMatch || beneficiaryMatch || notesMatch;
      }

      return true;
    });
  }, [transactions, filterType, selectedHalaqahId, searchTerm]);

  const handleExportExcel = () => {
    const headers = [
      'رقم السند',
      'نوع المعاملة',
      'التصنيف',
      'المبلغ (ش.ج)',
      'المتبرع / المستفيد',
      'الحلقة المستهدفة',
      'طريقة الدفع',
      'التاريخ',
      'البيان',
    ];
    const rows = filteredTransactions.map((tx) => [
      tx.receiptNumber,
      tx.type === 'INCOME' ? 'تبرع / وقف وارد' : 'مصروف تشغيلي',
      tx.type === 'INCOME'
        ? (tx.incomeCategory && (INCOME_CATEGORY_LABELS as any)[tx.incomeCategory]) || tx.incomeCategory || 'تبرع عام'
        : (tx.expenseCategory && (EXPENSE_CATEGORY_LABELS as any)[tx.expenseCategory]) || tx.expenseCategory || 'مصروف تشغيلي',
      tx.amount,
      tx.type === 'INCOME'
        ? tx.donorName || 'فاعل خير'
        : tx.beneficiaryName || 'مستفيد',
      tx.targetHalaqah?.name || 'صندوق المسجد العام',
      (PAYMENT_METHOD_LABELS as any)[tx.paymentMethod] || tx.paymentMethod,
      new Date(tx.transactionDate).toLocaleDateString('ar-EG'),
      tx.notes || '',
    ]);
    exportToCsv(
      `سجل_مالية_مسجد_بيان_${new Date().toISOString().slice(0, 10)}`,
      headers,
      rows
    );
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
      {/* شريط تصفية الجدول */}
      <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* أزرار تصفية نوع المعاملة */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-2xl w-fit">
          <button
            type="button"
            onClick={() => setFilterType('ALL')}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterType === 'ALL'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            كافة السندات ({transactions.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('INCOME')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterType === 'INCOME'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>التبرعات والوقفيات</span>
          </button>
          <button
            type="button"
            onClick={() => setFilterType('EXPENSE')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterType === 'EXPENSE'
                ? 'bg-rose-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingDown className="w-3.5 h-3.5" />
            <span>المصروفات والإكراميات</span>
          </button>
        </div>

        {/* مُرشّحات الحلقة والبحث */}
        <div className="flex flex-wrap items-center gap-3">
          {/* القائمة المنسدلة للحلقة */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedHalaqahId}
              onChange={(e) => setSelectedHalaqahId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-bayan-olive-900/30"
            >
              <option value="ALL">كافة الحلقات وقاعات المسجد</option>
              {halaqat.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>

          {/* مربع البحث */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="بحث برقم السند، المتبرع، البيان..."
              className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-bayan-olive-900/30"
            />
          </div>

          {/* زر التصدير إلى Excel */}
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs shrink-0"
            title="تصدير كشف المعاملات المالية إلى Excel / CSV"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>تصدير Excel</span>
          </button>
        </div>
      </div>

      {/* جسم الجدول */}
      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-slate-50/80 text-[11px] font-black text-slate-500 uppercase tracking-wider border-b border-slate-100">
              <th className="py-3.5 px-5">رقم السند</th>
              <th className="py-3.5 px-4">نوع المعاملة</th>
              <th className="py-3.5 px-4">الطرف (المتبرع / المستفيد)</th>
              <th className="py-3.5 px-4">الحلقة المخصصة</th>
              <th className="py-3.5 px-4">المبلغ</th>
              <th className="py-3.5 px-4">طريقة الدفع</th>
              <th className="py-3.5 px-4">التاريخ</th>
              <th className="py-3.5 px-5 text-center">السند الرسمي</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-xs">
            {filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400 font-semibold">
                  لا توجد سندات أو معاملات مطابقة للبحث أو الفلتر المحدد
                </td>
              </tr>
            ) : (
              filteredTransactions.map((tx) => {
                const isIncome = tx.type === TransactionType.INCOME;
                const categoryLabel = isIncome
                  ? tx.incomeCategory
                    ? INCOME_CATEGORY_LABELS[tx.incomeCategory]
                    : 'تبرع عام'
                  : tx.expenseCategory
                  ? EXPENSE_CATEGORY_LABELS[tx.expenseCategory]
                  : 'مصروف تشغيلي';

                return (
                  <tr
                    key={tx._id}
                    className="hover:bg-slate-50/70 transition-colors group font-medium"
                  >
                    {/* رقم السند */}
                    <td className="py-3.5 px-5 font-mono font-bold text-slate-900">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px]">
                        {tx.receiptNumber}
                      </span>
                    </td>

                    {/* النوع والتصنيف */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        {isIncome ? (
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                        )}
                        <span className="font-bold text-slate-800">{categoryLabel}</span>
                      </div>
                    </td>

                    {/* المتبرع أو المستفيد */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">
                        {isIncome
                          ? tx.donorName || 'فاعل خير'
                          : tx.beneficiaryName || 'مستفيد'}
                      </div>
                      {tx.notes && (
                        <div className="text-[11px] text-slate-400 truncate max-w-xs mt-0.5">
                          {tx.notes}
                        </div>
                      )}
                    </td>

                    {/* الحلقة المستهدفة */}
                    <td className="py-3.5 px-4">
                      {tx.targetHalaqah ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-bayan-olive-50 text-bayan-olive-900 text-[11px] font-bold border border-bayan-olive-200/60">
                          <Building2 className="w-3 h-3 text-bayan-olive-700" />
                          <span>{tx.targetHalaqah.name}</span>
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-semibold">
                          عام للمركز
                        </span>
                      )}
                    </td>

                    {/* المبلغ */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-sm font-black ${
                          isIncome ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {tx.amount.toLocaleString('ar-EG')}{' '}
                        <span className="text-[10px] font-semibold text-slate-500">شيكل</span>
                      </span>
                    </td>

                    {/* طريقة الدفع */}
                    <td className="py-3.5 px-4 text-slate-600 font-semibold text-[11px]">
                      {PAYMENT_METHOD_LABELS[tx.paymentMethod] || 'نقدي'}
                    </td>

                    {/* التاريخ */}
                    <td className="py-3.5 px-4 text-slate-500 font-semibold text-[11px] whitespace-nowrap">
                      {new Date(tx.transactionDate).toLocaleDateString('ar-EG', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>

                    {/* إجراء الطباعة */}
                    <td className="py-3.5 px-5 text-center">
                      <button
                        type="button"
                        onClick={() => onSelectVoucher(tx)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-bayan-olive-900 hover:text-white text-slate-700 text-xs font-bold transition-all shadow-2xs cursor-pointer group/btn"
                        title="معاينة وطباعة السند الرسمي"
                      >
                        <Printer className="w-3.5 h-3.5 text-slate-500 group-hover/btn:text-bayan-gold-400 transition-colors" />
                        <span>طباعة</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
