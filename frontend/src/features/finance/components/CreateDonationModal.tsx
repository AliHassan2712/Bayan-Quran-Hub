'use client';

import React, { useState, useEffect } from 'react';
import { X, PlusCircle, Loader2 } from 'lucide-react';
import {
  IncomeCategory,
  PaymentMethod,
  INCOME_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../types/finance.types';
import { RecordDonationPayload } from '../services/finance.service';

interface CreateDonationModalProps {
  isOpen: boolean;
  onClose: () => void;
  halaqat: Array<{ id: string; name: string }>;
  onSubmit: (payload: RecordDonationPayload) => Promise<void>;
}

export const CreateDonationModal: React.FC<CreateDonationModalProps> = ({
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
  const [donorName, setDonorName] = useState('فاعل خير');
  const [donorPhone, setDonorPhone] = useState('');
  const [incomeCategory, setIncomeCategory] = useState<IncomeCategory>(
    IncomeCategory.GENERAL_DONATION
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
      setError('يرجى إدخال مبلغ تبرع صحيح');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit({
        amount: Number(amount),
        donorName: donorName.trim() || 'فاعل خير',
        donorPhone: donorPhone.trim() || undefined,
        incomeCategory,
        targetHalaqah: targetHalaqah || null,
        paymentMethod,
        notes: notes.trim() || undefined,
        transactionDate,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء تسجيل التبرع');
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
        <div className="px-6 py-5 bg-gradient-to-r from-bayan-olive-950 to-bayan-olive-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-bayan-gold-500/20 text-bayan-gold-400 flex items-center justify-center">
              <PlusCircle className="w-5 h-5 text-bayan-gold-400" />
            </div>
            <div>
              <h3 className="text-base font-black">إصدار سند قبض تبرع ودعم</h3>
              <p className="text-[11px] text-slate-300 font-medium">
                توثيق التبرعات والوقفيات الواردة لحلقات المسجد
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
                مبلغ التبرع (شيكل) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="مثال: 500"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-bayan-olive-900/30 text-sm font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                تاريخ استلام التبرع
              </label>
              <input
                type="date"
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-bayan-olive-900/30 text-sm font-semibold"
              />
            </div>
          </div>

          {/* اسم المتبرع ورقم الهاتف */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                اسم المتبرع الكريم
              </label>
              <input
                type="text"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="فاعل خير"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-bayan-olive-900/30 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                رقم هاتف المتبرع (اختياري)
              </label>
              <input
                type="text"
                value={donorPhone}
                onChange={(e) => setDonorPhone(e.target.value)}
                placeholder="059xxxxxxx"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-bayan-olive-900/30 text-sm font-mono"
              />
            </div>
          </div>

          {/* التصنيف وطريقة الدفع */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                تصنيف التبرع / الدعم <span className="text-rose-500">*</span>
              </label>
              <select
                value={incomeCategory}
                onChange={(e) => setIncomeCategory(e.target.value as IncomeCategory)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-bayan-olive-900/30 text-xs font-bold"
              >
                {Object.values(IncomeCategory).map((cat) => (
                  <option key={cat} value={cat}>
                    {INCOME_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                طريقة الاستلام
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-bayan-olive-900/30 text-xs font-bold"
              >
                {Object.values(PaymentMethod).map((pm) => (
                  <option key={pm} value={pm}>
                    {PAYMENT_METHOD_LABELS[pm]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* الحلقة المستهدفة (في حال الكفالة المخصصة) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              تخصيص الدعم لحلقة معينة بالمسجد (اختياري)
            </label>
            <select
              value={targetHalaqah}
              onChange={(e) => setTargetHalaqah(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-bayan-olive-900/30 text-xs font-semibold"
            >
              <option value="">دعم عام لكافة الحلقات (غير مخصص لحلقة بعينها)</option>
              {halaqat.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>

          {/* الملاحظات */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              البيان / ملاحظات السند
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: صدقة جارية، كفالة سنوية عن روح فلان..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-bayan-olive-900/30 text-xs font-medium"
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
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-bayan-olive-900 hover:bg-bayan-olive-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-bayan-gold-400" />
                  <span>جاري إصدار السند...</span>
                </>
              ) : (
                <span>حفظ وإصدار السند</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
