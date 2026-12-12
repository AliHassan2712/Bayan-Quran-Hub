'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Send,
  X,
  Bell,
  User,
  Users,
  Shield,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Wallet,
  GraduationCap,
  CalendarCheck2,
} from 'lucide-react';
import { notificationService } from '../services/notification.service';
import { studentService, StudentItem } from '@/features/students';
import { useAuthSession } from '@/features/auth';
import { UserRole } from '@/shared';

interface SendNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const SendNotificationModal: React.FC<SendNotificationModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { user } = useAuthSession();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [targetType, setTargetType] = useState<'ADMINISTRATION' | 'STUDENT' | 'PARENT'>(
    user?.role === UserRole.ACCOUNTANT || user?.role === UserRole.REGISTRAR
      ? 'ADMINISTRATION'
      : 'STUDENT'
  );
  const [recipientId, setRecipientId] = useState<string>('');
  const [notificationType, setNotificationType] = useState<string>('SYSTEM');
  const [title, setTitle] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [link, setLink] = useState<string>('');

  const [students, setStudents] = useState<StudentItem[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // تحميل الطلاب للاختيار من القائمة المنسدلة
  useEffect(() => {
    if (!isOpen) return;

    if (targetType === 'STUDENT' || targetType === 'PARENT') {
      setIsLoadingStudents(true);
      studentService
        .getStudents({
          limit: 150,
          halaqahId: user?.role === UserRole.TEACHER && user.halaqahId ? user.halaqahId : undefined,
        })
        .then((res) => {
          setStudents(res.students || []);
        })
        .catch((err) => {
          console.error('Failed to load students for notification:', err);
        })
        .finally(() => {
          setIsLoadingStudents(false);
        });
    }
  }, [isOpen, targetType, user]);

  if (!isOpen || !mounted) return null;

  const filteredStudents = students.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    const name = (s.user?.name || '').toLowerCase();
    const parentName = (s.parent?.name || '').toLowerCase();
    return name.includes(q) || parentName.includes(q);
  });

  const handleApplyTemplate = (tpl: {
    type: string;
    title: string;
    message: string;
    target: 'ADMINISTRATION' | 'STUDENT' | 'PARENT';
  }) => {
    setNotificationType(tpl.type);
    setTitle(tpl.title);
    setMessage(tpl.message);
    setTargetType(tpl.target);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!title.trim() || !message.trim()) {
      setError('يرجى كتابة عنوان الإشعار ونصه');
      return;
    }

    if ((targetType === 'STUDENT' || targetType === 'PARENT') && !recipientId) {
      setError('يرجى تحديد الطالب أو ولي الأمر المستلم');
      return;
    }

    setIsSubmitting(true);
    try {
      await notificationService.sendNotification({
        targetType,
        recipientId: recipientId || undefined,
        title: title.trim(),
        message: message.trim(),
        type: notificationType,
        link: link.trim() || undefined,
      });

      setSuccessMsg('تم إرسال الإشعار بنجاح إلى المستلم!');
      setTimeout(() => {
        onSuccess?.();
        onClose();
      }, 1500);
    } catch (err: any) {
      console.error('Failed to send notification:', err);
      setError(err?.response?.data?.message || err?.message || 'فشل في إرسال الإشعار');
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[99999] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      style={{ margin: 0, top: 0, left: 0, right: 0, bottom: 0 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden my-auto animate-in zoom-in-95 duration-150"
      >
        {/* الترويسة */}
        <div className="shrink-0 px-6 py-4 bg-gradient-to-l from-bayan-olive-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-bayan-gold-500/20 text-bayan-gold-400 flex items-center justify-center border border-bayan-gold-500/30">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-bayan-gold-200">
                إرسال إشعار خاص وموجّه
              </h3>
              <p className="text-xs text-slate-400">
                بث رسالة فورية عبر النظام إلى الطالب، ولي الأمر، أو الإدارة
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* جسم النموذج */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-right">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* شرائح القوالب السريعة */}
          <div>
            <label className="block text-[11px] font-extrabold text-slate-500 mb-1.5">
              قوالب جاهزة سريعة
            </label>
            <div className="flex flex-wrap gap-1.5 text-xs">
              <button
                type="button"
                onClick={() =>
                  handleApplyTemplate({
                    type: 'STUDENT',
                    title: '🌟 إشادة بإتقان الورد القرآني',
                    message: 'نبارك للطالب تميزه وإتقانه لحفظ مقرر اليوم مع التزامه بآداب الحلقة وأحكام التجويد.',
                    target: 'STUDENT',
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-800 border border-purple-200 hover:bg-purple-100 font-bold text-[11px] transition-colors cursor-pointer"
              >
                🌟 إشادة بالتميز
              </button>
              <button
                type="button"
                onClick={() =>
                  handleApplyTemplate({
                    type: 'ATTENDANCE',
                    title: '⚠️ تنبيه غياب وتأخر عن الحلقة',
                    message: 'نحيطكم علماً بتغيب الطالب عن حلقة القرآن اليوم، نرجو المتابعة الحثيثة والتواصل لإبداء العذر.',
                    target: 'PARENT',
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 font-bold text-[11px] transition-colors cursor-pointer"
              >
                ⚠️ تنبيه غياب لولي الأمر
              </button>
              <button
                type="button"
                onClick={() =>
                  handleApplyTemplate({
                    type: 'FINANCE',
                    title: '💳 تذكير بمستحقات المساهمة الشهرية',
                    message: 'يرجى مراجعة قسم المحاسبة لتسوية مستحقات رسوم الدورة الشهرية مع خالص الشكر والتقدير.',
                    target: 'PARENT',
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 font-bold text-[11px] transition-colors cursor-pointer"
              >
                💳 إشعار مالي
              </button>
              <button
                type="button"
                onClick={() =>
                  handleApplyTemplate({
                    type: 'SYSTEM',
                    title: '📋 مذكرة موجهة لإدارة المجمع القرآني',
                    message: 'نرفع لفضيلتكم تقرير متابعة حول انتظام الحلقة واحتياجات الطلاب للمراجعة والتوجيه.',
                    target: 'ADMINISTRATION',
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-300 hover:bg-slate-200 font-bold text-[11px] transition-colors cursor-pointer"
              >
                📋 مذكرة للإدارة
              </button>
            </div>
          </div>

          {/* 1. تبويبات الفئة المستهدفة */}
          <div>
            <label className="block text-xs font-black text-slate-700 mb-1.5">
              جهة الاستلام الموجه إليها الإشعار
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setTargetType('STUDENT');
                  setRecipientId('');
                }}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  targetType === 'STUDENT'
                    ? 'border-bayan-olive bg-bayan-olive/10 text-bayan-olive shadow-xs ring-1 ring-bayan-olive'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>طالب محدد</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTargetType('PARENT');
                  setRecipientId('');
                }}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  targetType === 'PARENT'
                    ? 'border-bayan-olive bg-bayan-olive/10 text-bayan-olive shadow-xs ring-1 ring-bayan-olive'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>ولي أمر الطالب</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTargetType('ADMINISTRATION');
                  setRecipientId('');
                }}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  targetType === 'ADMINISTRATION'
                    ? 'border-bayan-olive bg-bayan-olive/10 text-bayan-olive shadow-xs ring-1 ring-bayan-olive'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span>إدارة المجمع</span>
              </button>
            </div>
          </div>

          {/* 2. محدد المستلم إذا كان STUDENT أو PARENT */}
          {(targetType === 'STUDENT' || targetType === 'PARENT') && (
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>
                  {targetType === 'STUDENT' ? 'اختر الطالب المعني:' : 'اختر الطالب لتوجيه الإشعار لولي أمره:'}
                </span>
                {isLoadingStudents && (
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" /> جاري التحميل...
                  </span>
                )}
              </div>

              <input
                type="text"
                placeholder="ابحث بالاسم لتصفية القائمة..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="w-full h-8 px-3 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-bayan-olive"
              />

              <select
                value={recipientId}
                onChange={(e) => setRecipientId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-bayan-olive"
                required
              >
                <option value="">-- اضغط للاختيار من القائمة --</option>
                {filteredStudents.map((st) => {
                  const targetUserIdentifier =
                    targetType === 'STUDENT'
                      ? st.user?.id || st.id
                      : st.parent?.id || st.user?.id || st.id;
                  const displayName =
                    targetType === 'STUDENT'
                      ? st.user?.name || 'طالب'
                      : `${st.parent?.name || 'ولي أمر'} (طالب: ${st.user?.name || 'طالب'})`;

                  return (
                    <option key={st.id} value={targetUserIdentifier}>
                      {displayName} {st.halaqah?.name ? `• ${st.halaqah.name}` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {/* 3. نوع الإشعار وعنوانه */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                نوع الإشعار
              </label>
              <select
                value={notificationType}
                onChange={(e) => setNotificationType(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-bayan-olive"
              >
                <option value="SYSTEM">عام / إداري</option>
                <option value="ALERT">تنبيه ومتابعة</option>
                <option value="ATTENDANCE">حضور وغياب</option>
                <option value="FINANCE">مالي ومستحقات</option>
                <option value="STUDENT">تعليمي وتربوي</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                عنوان الإشعار
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: تنبيه متابعة الحفظ اليومي"
                className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-bayan-olive"
                required
              />
            </div>
          </div>

          {/* 4. محتوى الرسالة */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              نص الإشعار والرسالة
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="اكتب تفاصيل الرسالة بوضوح، وسيتم إرسالها فوراً إلى صندوق إشعارات المستلم..."
              className="w-full p-3 rounded-xl border border-slate-300 bg-white text-xs leading-relaxed text-slate-900 focus:outline-none focus:ring-2 focus:ring-bayan-olive resize-none"
              required
            />
          </div>

          {/* 5. رابط اختياري */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              رابط انتقال سريع اختياري
            </label>
            <input
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="/dashboard/attendance أو /dashboard/finance"
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700 focus:outline-none focus:border-bayan-olive"
            />
          </div>

          {/* الإجراءات */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-bayan-olive hover:bg-bayan-olive-900 text-white text-xs font-extrabold flex items-center gap-2 transition-all shadow-md cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جاري الإرسال...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>إرسال الإشعار الآن</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

