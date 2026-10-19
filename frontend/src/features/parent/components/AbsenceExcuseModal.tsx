'use client';

import React, { useState } from 'react';
import { Calendar, FileText, Check, AlertCircle, Loader2 } from 'lucide-react';
import { Modal } from '@/shared';
import { parentService } from '../services/parent.service';

interface AbsenceExcuseModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentId: string;
  childName: string;
  onSuccess?: () => void;
}

const PRESET_REASONS = [
  'وعكة صحية / إرهاق مرضي',
  'ظرف عائلي طارئ',
  'مراجعة طبية في موعد الحلقة',
  'سفر مؤقت مع العائلة',
  'امتحانات ومذاكرة مدرسية',
];

export const AbsenceExcuseModal: React.FC<AbsenceExcuseModalProps> = ({
  isOpen,
  onClose,
  studentId,
  childName,
  onSuccess,
}) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(todayStr);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) {
      setError('يرجى تحديد تاريخ الغياب');
      return;
    }
    if (!reason || reason.trim().length < 3) {
      setError('يرجى كتابة سبب العذر بشكل واضح');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const msg = await parentService.submitAbsenceExcuse(studentId, {
        date,
        reason: reason.trim(),
      });
      setSuccessMsg(msg);
      setTimeout(() => {
        setReason('');
        setSuccessMsg(null);
        onClose();
        if (onSuccess) onSuccess();
      }, 1400);
    } catch (err: any) {
      setError(err?.message || 'فشل في توثيق عذر الغياب');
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
          onClose();
        }
      }}
      title="تقديم عذر غياب مسبق"
      description={`إشعار الشيخ المحفّظ وإدارة المركز بغياب الابن ${childName}`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-3 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2 p-3 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl">
            <Check className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            تاريخ الغياب المعتذر عنه
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full pr-10 pl-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#1C4B33] focus:border-transparent"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            خيارات سريعة للأعذار الشائعة:
          </label>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_REASONS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setReason(preset)}
                className={`text-xs px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                  reason === preset
                    ? 'bg-[#1C4B33] text-white border-[#1C4B33]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            تفاصيل العذر أو ملاحظة لشيخ الحلقة:
          </label>
          <div className="relative">
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="اكتب سبب الغياب بالتفصيل إن أردت إحاطة الشيخ المحفظ..."
              className="w-full p-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#1C4B33] focus:border-transparent resize-none"
              required
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={loading || !reason.trim()}
            className="flex items-center gap-2 px-5 py-2.5 text-xs font-black text-white bg-[#1C4B33] hover:bg-[#153826] active:scale-98 rounded-xl shadow-md transition-all disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري الإرسال...</span>
              </>
            ) : (
              <span>إرسال العذر وتوثيقه</span>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
