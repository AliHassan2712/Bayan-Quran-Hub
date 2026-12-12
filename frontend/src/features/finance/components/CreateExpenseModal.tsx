'use client';

import React, { useState, useEffect } from 'react';
import { X, MinusCircle, Loader2 } from 'lucide-react';
import {
  ExpenseCategory,
  PaymentMethod,
  EXPENSE_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../types/finance.types';
import { RecordExpensePayload } from '../services/finance.service';

interface CreateExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  halaqat: Array<{ id: string; name: string }>;
  onSubmit: (payload: RecordExpensePayload) => Promise<void>;
}

export const CreateExpenseModal: React.FC<CreateExpenseModalProps> = ({
  isOpen,
  onClose,
  halaqat,
  onSubmit,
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

  const [amount, setAmount] = useState<number | ''>('');
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>(
    ExpenseCategory.TEACHER_HONORARIUM
  );
  const [targetHalaqah, setTargetHalaqah] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [notes, setNotes] = useState('');
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) {
      setError('يرجى إدخال مبلغ مصروف صحيح');
      return;
    }

    if (!beneficiaryName.trim()) {
      setError('يرجى كتابة اسم المستفيد أو الجهة المصروف لها');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        amount: Number(amount),
        beneficiaryName: beneficiaryName.trim(),
        expenseCategory,
        targetHalaqah: targetHalaqah || null,
        paymentMethod,
        notes: notes.trim() || undefined,
        transactionDate,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء تسجيل المصروف');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden [direction:rtl]"
      >
        {/* الترويسة */}
        <div className="px-6 py-5 bg-gradient-to-r from-rose-950 via-rose-900 to-rose-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/10 text-rose-300 flex items-center justify-center">
              <MinusCircle className="w-5 h-5 text-rose-300" />
            </div>
            <div>
              <h3 className="text-base font-black">تسجيل مصروف / إكرامية حلقة</h3>
              <p className="text-[11px] text-slate-300 font-medium">
                توثيق النفقات التشغيلية ومكافآت المشايخ وجوائز الطلاب
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* جسم النموذج */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {error}
            </div>
          )}

          {/* المبلغ والتاريخ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                المبلغ المصروف (شيكل) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="مثال: 300"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-900/30 text-sm font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                تاريخ حدوث الصرف
              </label>
              <input
                type="date"
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-900/30 text-sm font-semibold"
              />
            </div>
          </div>

          {/* اسم المستفيد والتصنيف */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                المستفيد / الجهة المنفذة <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={beneficiaryName}
                onChange={(e) => setBeneficiaryName(e.target.value)}
                placeholder="مثال: الشيخ فلان، مكتبة القدس..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-900/30 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                تصنيف النفقة <span className="text-rose-500">*</span>
              </label>
              <select
                value={expenseCategory}
                onChange={(e) => setExpenseCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-900/30 text-xs font-bold"
              >
                {Object.values(ExpenseCategory).map((cat) => (
                  <option key={cat} value={cat}>
                    {EXPENSE_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* الحلقة المستهدفة وطريقة الدفع */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                الحلقة المستفيدة من النفقة
              </label>
              <select
                value={targetHalaqah}
                onChange={(e) => setTargetHalaqah(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-900/30 text-xs font-semibold"
              >
                <option value="">مصروف عام للمركز / قاعات الحلقات</option>
                {halaqat.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                طريقة الدفع
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-900/30 text-xs font-bold"
              >
                {Object.values(PaymentMethod).map((pm) => (
                  <option key={pm} value={pm}>
                    {PAYMENT_METHOD_LABELS[pm]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* الملاحظات */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              البيان والتفاصيل
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: إكرامية شهر رجب، شراء جوائز مسابقة حفظ سورة الكهف..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-900/30 text-xs font-medium"
            />
          </div>

          {/* الإجراءات */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>جاري تسجيل المصروف...</span>
                </>
              ) : (
                <span>حفظ سند الصرف</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
