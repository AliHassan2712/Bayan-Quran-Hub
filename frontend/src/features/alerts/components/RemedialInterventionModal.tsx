'use client';

import React, { useState } from 'react';
import {
  PerformanceAlertItem,
  AlertStatus,
  ALERT_STATUS_CONFIG,
  ALERT_SEVERITY_CONFIG,
} from '../types/alert.types';
import { alertService } from '../services/alert.service';
import {
  AlertTriangle,
  X,
  CheckCircle2,
  Clock,
  Bot,
  Sparkles,
  ShieldAlert,
  Loader2,
  MessageSquareQuote,
  GraduationCap,
  Save,
} from 'lucide-react';

interface RemedialInterventionModalProps {
  alert: PerformanceAlertItem;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedAlert: PerformanceAlertItem) => void;
}

export const RemedialInterventionModal: React.FC<RemedialInterventionModalProps> = ({
  alert,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [status, setStatus] = useState<AlertStatus>(alert.status || AlertStatus.IN_PROGRESS);
  const [resolutionNotes, setResolutionNotes] = useState<string>(
    alert.resolutionNotes || ''
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const severityCfg = ALERT_SEVERITY_CONFIG[alert.severity] || {
    label: alert.severity,
    bg: 'bg-rose-50',
    text: 'text-rose-900',
    border: 'border-rose-300',
    badgeBg: 'bg-rose-600 text-white',
    iconColor: 'text-rose-600',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const alertId = alert._id || alert.id || '';
      const updated = await alertService.updateAlertStatus(alertId, {
        status,
        resolutionNotes,
      });
      onSuccess(updated);
      onClose();
    } catch (err: any) {
      console.error('Failed to update alert:', err);
      setError(err.response?.data?.message || err.message || 'فشل تحديث حالة الإنذار');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* الترويسة */}
        <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-xs ${severityCfg.bg} ${severityCfg.iconColor} border ${severityCfg.border}`}>
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-slate-900">
                  توثيق التدخل العلاجي للتعثر الأكاديمي
                </h2>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${severityCfg.badgeBg}`}>
                  {severityCfg.label}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                الطالب: {alert.student?.user?.name} • حلقة: {alert.halaqah?.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-200/70 hover:bg-slate-300 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* جسم النموذج */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
              {error}
            </div>
          )}

          {/* صندوق ملخص التنبيه */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <h4 className="text-xs font-black text-slate-900">{alert.title}</h4>
            <p className="text-xs text-slate-600 leading-relaxed">{alert.description}</p>
          </div>

          {/* الإجراء العلاجي الموصى به بالذكاء الاصطناعي */}
          {alert.aiRecommendedAction && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50/50 to-amber-50 border border-amber-200 text-xs space-y-2.5">
              <div className="flex items-center gap-1.5 font-black text-amber-950">
                <Bot className="w-4 h-4 text-emerald-700" />
                <span>خطة التدخل المقترحة من الذكاء الاصطناعي (AI):</span>
              </div>

              {alert.aiRecommendedAction.pedagogicalAction && (
                <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200/80">
                  <span className="font-bold text-[#1C4B33] block mb-0.5">خطوات المحفّظ داخل الحلقة:</span>
                  <p className="text-slate-700">{alert.aiRecommendedAction.pedagogicalAction}</p>
                </div>
              )}

              {alert.aiRecommendedAction.parentNotificationAdvice && (
                <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200/80">
                  <span className="font-bold text-amber-900 block mb-0.5">تنسيق المتابعة مع ولي الأمر:</span>
                  <p className="text-slate-700">{alert.aiRecommendedAction.parentNotificationAdvice}</p>
                </div>
              )}
            </div>
          )}

          {/* اختيار الحالة */}
          <div>
            <label className="block text-xs font-black text-slate-800 mb-1.5">
              تحديث حالة التنبيه والإنذار
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                AlertStatus.OPEN,
                AlertStatus.IN_PROGRESS,
                AlertStatus.RESOLVED,
                AlertStatus.DISMISSED,
              ].map((st) => {
                const cfg = ALERT_STATUS_CONFIG[st];
                const isSelected = status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatus(st)}
                    className={`p-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#1C4B33] text-white border-[#1C4B33] shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ملاحظات المعالجة */}
          <div>
            <label className="block text-xs font-black text-slate-800 mb-1.5">
              توثيق الإجراء المتخذ والملاحظات العلاجية
            </label>
            <textarea
              rows={3}
              required={status === AlertStatus.RESOLVED}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="مثال: تم التواصل مع ولي الأمر هاتفياً والاتفاق على تكثيف التسميع المنزلي، وتم خفض الورد في خطة الحفظ الجديدة لنصف وجه..."
              className="w-full p-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4B33] transition-all"
            />
          </div>

          {/* الإجراءات */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-100 transition-all cursor-pointer"
            >
              إلغاء
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-[#1C4B33] hover:bg-[#143725] text-white text-xs font-black transition-all shadow-md active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>جاري الحفظ...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 text-[#C28E5C]" />
                  <span>حفظ وتوثيق الإجراء</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
