'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Building2,
  Loader2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import {
  FinanceOverviewData,
  FinancialTransactionItem,
  HalaqahBudgetItem,
} from '../types/finance.types';
import {
  financeService,
  RecordDonationPayload,
  RecordExpensePayload,
} from '../services/finance.service';
import { halaqahService } from '@/features/halaqat';
import { FinanceStatsHeader } from '../components/FinanceStatsHeader';
import { TransactionsTable } from '../components/TransactionsTable';
import { HalaqatBudgetGrid } from '../components/HalaqatBudgetGrid';
import { CreateDonationModal } from '../components/CreateDonationModal';
import { CreateExpenseModal } from '../components/CreateExpenseModal';
import { PrintableVoucherModal } from '../components/PrintableVoucherModal';

export const FinanceView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'transactions' | 'budgets'>('transactions');

  // حالات البيانات الرئيسية
  const [overview, setOverview] = useState<FinanceOverviewData | null>(null);
  const [transactions, setTransactions] = useState<FinancialTransactionItem[]>([]);
  const [budgets, setBudgets] = useState<HalaqahBudgetItem[]>([]);
  const [halaqatList, setHalaqatList] = useState<Array<{ id: string; name: string }>>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // حالات النوافذ المنبثقة
  const [isDonationModalOpen, setIsDonationModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [selectedVoucher, setSelectedVoucher] = useState<FinancialTransactionItem | null>(null);
  const [defaultTargetHalaqahId, setDefaultTargetHalaqahId] = useState<string>('');

  // جلب البيانات الأولية
  const loadFinanceData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewData, transactionsData, budgetsData, halaqatData] = await Promise.all([
        financeService.getFinanceOverview(),
        financeService.getTransactions(),
        financeService.getHalaqatBudgets(),
        halaqahService.getHalaqat({ limit: 50 }),
      ]);

      setOverview(overviewData);
      setTransactions(transactionsData);
      setBudgets(budgetsData);

      const mappedHalaqat = (halaqatData.items || halaqatData.halaqat || []).map((h: any) => ({
        id: h.id || h._id,
        name: h.name,
      }));
      setHalaqatList(mappedHalaqat);
    } catch (err: any) {
      console.error('[Load Finance Error]:', err);
      setError(err?.message || 'فشل في تحميل بيانات مالية المسجد');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFinanceData();
  }, [loadFinanceData]);

  // معالجة تسجيل التبرع
  const handleRecordDonation = async (payload: RecordDonationPayload) => {
    const newTx = await financeService.recordDonation(payload);
    // إعادة تحميل البيانات وعرض السند القابل للطباعة فوراً
    await loadFinanceData();
    setSelectedVoucher(newTx);
  };

  // معالجة تسجيل المصروف
  const handleRecordExpense = async (payload: RecordExpensePayload) => {
    const newTx = await financeService.recordExpense(payload);
    await loadFinanceData();
    setSelectedVoucher(newTx);
  };

  // إجراءات سريعة من بطاقة الحلقة
  const handleSponsorHalaqah = (halaqahId: string) => {
    setDefaultTargetHalaqahId(halaqahId);
    setIsDonationModalOpen(true);
  };

  const handleSpendHalaqah = (halaqahId: string) => {
    setDefaultTargetHalaqahId(halaqahId);
    setIsExpenseModalOpen(true);
  };

  if (loading && !overview) {
    return (
      <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 shadow-2xs [direction:rtl]">
        <Loader2 className="w-9 h-9 animate-spin text-bayan-olive-900 mx-auto mb-3" />
        <h3 className="text-sm font-black text-slate-800">
          جاري تحميل بيانات مالية المسجد وميزانيات الحلقات...
        </h3>
        <p className="text-xs text-slate-500 font-semibold mt-1">
          يتم جلب سجل السندات وتبرعات وقفيات القرآن الكريم
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 [direction:rtl]">
      {/* الترويسة العلوية والإحصائيات السريعة */}
      <FinanceStatsHeader
        overview={overview}
        onOpenDonationModal={() => {
          setDefaultTargetHalaqahId('');
          setIsDonationModalOpen(true);
        }}
        onOpenExpenseModal={() => {
          setDefaultTargetHalaqahId('');
          setIsExpenseModalOpen(true);
        }}
      />

      {/* لافتة الخطأ */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadFinanceData}
            className="px-3 py-1 bg-white border border-rose-300 rounded-lg text-xs font-bold hover:bg-rose-100 transition-colors"
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {/* شريط التبويبات */}
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('transactions')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'transactions'
                ? 'bg-bayan-olive-900 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            <FileText className="w-4 h-4 text-bayan-gold-400" />
            <span>سجل السندات والمعاملات ({transactions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('budgets')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'budgets'
                ? 'bg-bayan-olive-900 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            <Building2 className="w-4 h-4 text-bayan-gold-400" />
            <span>ميزانيات وتكاليف الحلقات ({budgets.length})</span>
          </button>
        </div>

        <span className="hidden sm:inline text-xs font-semibold text-slate-400">
          تحديث تلقائي لحركة الصندوق والخزينة
        </span>
      </div>

      {/* التبويب 1: جدول المعاملات المالية */}
      {activeTab === 'transactions' && (
        <TransactionsTable
          transactions={transactions}
          halaqat={halaqatList}
          onSelectVoucher={(tx) => setSelectedVoucher(tx)}
        />
      )}

      {/* التبويب 2: شبكة ميزانيات الحلقات */}
      {activeTab === 'budgets' && (
        <HalaqatBudgetGrid
          budgets={budgets}
          onSponsorHalaqah={handleSponsorHalaqah}
          onSpendHalaqah={handleSpendHalaqah}
        />
      )}

      {/* النوافذ المنبثقة */}
      <CreateDonationModal
        isOpen={isDonationModalOpen}
        onClose={() => setIsDonationModalOpen(false)}
        halaqat={halaqatList}
        onSubmit={handleRecordDonation}
      />

      <CreateExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        halaqat={halaqatList}
        onSubmit={handleRecordExpense}
      />

      <PrintableVoucherModal
        transaction={selectedVoucher}
        isOpen={!!selectedVoucher}
        onClose={() => setSelectedVoucher(null)}
      />
    </div>
  );
};
