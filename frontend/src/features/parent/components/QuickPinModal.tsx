'use client';

import React, { useState } from 'react';
import { KeyRound, Check, AlertCircle, Loader2 } from 'lucide-react';
import { Modal } from '@/shared';
import { parentService } from '../services/parent.service';

interface QuickPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentId: string;
  childName: string;
  onSuccess?: () => void;
}

export const QuickPinModal: React.FC<QuickPinModalProps> = ({
  isOpen,
  onClose,
  studentId,
  childName,
  onSuccess,
}) => {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pin.trim();

    if (!/^\d{4}$/.test(cleanPin)) {
      setError('يرجى إدخال رمز دخول يتكون من ٤ أرقام عددية فقط (مثال: 1234)');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const msg = await parentService.updateQuickPin(studentId, cleanPin);
      setSuccessMsg(msg);
      setTimeout(() => {
        setPin('');
        setSuccessMsg(null);
        onClose();
        if (onSuccess) onSuccess();
      }, 1200);
    } catch (err: any) {
      setError(err?.message || 'فشل في تحديث رمز الدخول');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!loading) {
          setError(null);
          setSuccessMsg(null);
          setPin('');
          onClose();
        }
      }}
      title="تعديل رمز الدخول السريع (PIN)"
      description={`تعيين رمز دخول فريد ومباشر للابن ${childName} مكون من ٤ أرقام`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-3 text-xs font-bold text-rose-800 bg-rose-50 border border-rose-200 rounded-xl">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2 p-3 text-xs font-black text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl">
            <Check className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="bg-[#FAF5EB] border border-[#C28E5C]/35 rounded-2xl p-4 text-xs text-stone-800 leading-relaxed">
          <p className="font-black text-[#1C4B33] mb-1">💡 كيف يستفيد طفلك من هذا الرمز؟</p>
          يقوم الطفل بالدخول فوراً عبر شاشة <strong>دخول الأبطال</strong> بكتابة هذا الرمز المكون من ٤ أرقام فقط دون الحاجة لكتابة بريد أو رقم هاتف. احرص على اختيار رمز سهل الحفظ للطفل.
        </div>

        <div>
          <label className="block text-xs font-black text-stone-800 mb-1.5">
            رمز الدخول الجديد (٤ أرقام عددية)
          </label>
          <div className="relative">
            <KeyRound className="w-5 h-5 absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-500" />
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              value={pin}
              onChange={(e) => {
                // السماح بالأرقام فقط
                const val = e.target.value.replace(/\D/g, '');
                setPin(val);
                setError(null);
              }}
              placeholder="مثال: 1234"
              className="w-full pr-11 pl-4 py-3 bg-[#FAF7F2] border border-stone-300 rounded-xl text-stone-900 font-mono text-center tracking-[0.5em] text-xl font-black focus:outline-none focus:ring-2 focus:ring-[#1C4B33] focus:border-transparent transition-all"
              autoFocus
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-200">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2.5 text-xs font-bold text-stone-700 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={loading || pin.trim().length !== 4}
            className="flex items-center gap-2 px-5 py-2.5 text-xs font-black text-white bg-[#1C4B33] hover:bg-[#153826] active:scale-98 rounded-xl shadow-md transition-all disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#C28E5C]" />
                <span>جاري الحفظ والتحقق...</span>
              </>
            ) : (
              <span>حفظ الرمز السريع</span>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
