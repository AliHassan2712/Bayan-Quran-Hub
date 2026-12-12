'use client';

import React, { useState, useEffect } from 'react';
import { ManagedUser, UpdateUserData } from '../types/user.types';
import { userService } from '../services/user.service';
import { Modal, Button, UserRole, ROLE_LABELS } from '@/shared';
import {
  UserCog,
  GraduationCap,
  Sparkles,
  Dice5,
  KeyRound,
  AlertCircle,
  Users,
  ShieldCheck,
  Briefcase,
  BookOpen,
  Calculator,
  UserCheck,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  RotateCcw,
} from 'lucide-react';

interface EditUserModalProps {
  user: ManagedUser | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (userId: string, data: UpdateUserData) => Promise<void>;
}

// إعدادات الأدوار المرئية المطابقة لنافذة CreateUserModal
const ROLE_CONFIG: Record<
  UserRole,
  {
    icon: React.ComponentType<{ className?: string }>;
    tag: string;
  }
> = {
  [UserRole.STUDENT]: {
    icon: GraduationCap,
    tag: 'طالب قرآني',
  },
  [UserRole.TEACHER]: {
    icon: BookOpen,
    tag: 'معلم حلقة',
  },
  [UserRole.PARENT]: {
    icon: Users,
    tag: 'ولي أمر',
  },
  [UserRole.SUPERVISOR]: {
    icon: ShieldCheck,
    tag: 'مشرف تعليمي',
  },
  [UserRole.ACCOUNTANT]: {
    icon: Calculator,
    tag: 'محاسب مالي',
  },
  [UserRole.REGISTRAR]: {
    icon: UserCheck,
    tag: 'مسجل عام',
  },
  [UserRole.ADMIN]: {
    icon: Briefcase,
    tag: 'مدير النظام',
  },
};

export const EditUserModal: React.FC<EditUserModalProps> = ({
  user,
  isOpen,
  onClose,
  onUpdate,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.STUDENT);
  const [phone, setPhone] = useState('');
  const [originalPin, setOriginalPin] = useState('');
  const [studentPin, setStudentPin] = useState('');
  const [parentId, setParentId] = useState('');
  const [parents, setParents] = useState<ManagedUser[]>([]);
  const [copied, setCopied] = useState(false);
  const [resetPasswordToDefault, setResetPasswordToDefault] = useState(false);
  const [showAdvancedEmail, setShowAdvancedEmail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // تحميل قائمة أولياء الأمور عند فتح النافذة المنبثقة
  useEffect(() => {
    if (isOpen) {
      userService
        .getUsers({ role: UserRole.PARENT, limit: 100 })
        .then((res) => setParents(res.users || []))
        .catch((err) => console.error('Failed to load parents:', err));
    }
  }, [isOpen]);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      setRole(user.role);
      setPhone(user.phone || '');

      // تحليل معرف ولي الأمر
      const initialParentId =
        typeof user.parent === 'object' && user.parent
          ? (user.parent as any).id || (user.parent as any)._id || ''
          : typeof user.parent === 'string'
          ? user.parent
          : '';
      setParentId(initialParentId);

      // تحديد رمز الدخول (PIN) للطالب
      const savedPin = user.studentPin?.trim() || '';
      setOriginalPin(savedPin);
      if (savedPin) {
        setStudentPin(savedPin);
      } else {
        // حساب قديم بدون رمز دخول (PIN): توليد رمز مقترح من 4 أرقام تلقائيًا
        const generated = Math.floor(1000 + Math.random() * 9000).toString();
        setStudentPin(generated);
      }

      setCopied(false);
      setResetPasswordToDefault(false);
      setShowAdvancedEmail(false);
      setError(null);
    }
  }, [user]);

  if (!user) return null;

  const isStudent = role === UserRole.STUDENT;
  const isPinChanged = studentPin.trim() !== originalPin.trim();

  // توليد رمز دخول (PIN) عشوائي جديد من 4 أرقام للطلاب
  const generateRandomPin = () => {
    const randomPin = Math.floor(1000 + Math.random() * 9000).toString();
    setStudentPin(randomPin);
  };

  // استعادة رمز الدخول (PIN) الأصلي
  const handleRestoreOriginalPin = () => {
    setStudentPin(originalPin);
  };

  const handleCopyPin = (pinToCopy: string) => {
    if (!pinToCopy) return;
    navigator.clipboard.writeText(pinToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('الاسم الكامل مطلوب');
      return;
    }

    if (isStudent) {
      if (studentPin && !/^\d{4}$/.test(studentPin.trim())) {
        setError('رمز الدخول (PIN) يجب أن يتكون من 4 أرقام عددية فقط (مثال: 1234)');
        return;
      }
    } else {
      if (!email.trim()) {
        setError('البريد الإلكتروني مطلوب لكادر المركز وأولياء الأمور');
        return;
      }
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const payload: UpdateUserData = {
        name: name.trim(),
        role,
        phone: phone.trim() || undefined,
        resetPasswordToDefault,
      };

      if (isStudent) {
        payload.studentPin = studentPin.trim() || undefined;
        payload.parentId = parentId || undefined;
        if (email.trim()) {
          payload.email = email.trim();
        }
      } else {
        payload.email = email.trim();
      }

      await onUpdate(user.id, payload);
      onClose();
    } catch (err: any) {
      setError(err.message || 'فشل تحديث بيانات المستخدم');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title=""
      maxWidth="lg"
    >
      {/* الترويسة */}
      <div className="flex items-start gap-3.5 pb-4 mb-4 border-b border-slate-100">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1C4B33] to-[#2D6A4F] flex items-center justify-center text-white shadow-md shadow-[#1C4B33]/20 shrink-0">
          <UserCog className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg font-black text-slate-900 tracking-tight">
            تعديل بيانات الحساب
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            تحديث معلومات وصلاحيات: <span className="font-bold text-slate-700">{user.name}</span>
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2.5 animate-in fade-in"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* شبكة محدد الدور */}
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-2">
            الدور والصلاحية في المركز <span className="text-red-500">*</span>
          </label>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(user?.role === UserRole.STUDENT ? Object.values(UserRole) : [UserRole.TEACHER, UserRole.PARENT, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.ACCOUNTANT, UserRole.ADMIN]).map((r) => {
              const config = ROLE_CONFIG[r];
              const Icon = config.icon;
              const isSelected = role === r;

              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-2xl border text-center transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#1C4B33] bg-[#1C4B33]/5 text-[#1C4B33] ring-2 ring-[#1C4B33]/20 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 mb-1.5 transition-colors ${
                      isSelected ? 'text-[#1C4B33]' : 'text-slate-400'
                    }`}
                  />
                  <span className="text-xs font-bold leading-none">
                    {ROLE_LABELS[r]}
                  </span>
                  <span className="text-[10px] text-slate-400 mt-1 line-clamp-1">
                    {config.tag}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* حقل إدخال الاسم */}
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1.5">
            {isStudent ? 'اسم الطالب الكامل' : 'الاسم الكامل'} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1C4B33] focus:outline-none focus:ring-2 focus:ring-[#1C4B33]/20 shadow-xs"
            placeholder={isStudent ? 'مثال: عبد الله أحمد المنصور' : 'مثال: الشيخ عبد الرحمن محمد'}
            required
          />
        </div>

        {/* قسم مخصص للطالب مع عرض رمز الدخول (PIN) القديم */}
        {isStudent ? (
          <div className="space-y-3.5 p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-800">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-emerald-950">
                    بوابة دخول الطالب بالرمز السريع (PIN)
                  </h4>
                  <p className="text-[11px] text-emerald-700">
                    يستخدم الطالب هذا الرمز المكون من 4 أرقام لتسجيل الدخول الفوري
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-200/70 text-emerald-900 border border-emerald-300">
                مبسط للطفل
              </span>
            </div>

            {/* 1. بطاقة عرض رمز الدخول (PIN) الحالي / القديم */}
            <div className="p-3.5 rounded-xl bg-white border border-emerald-300 shadow-2xs">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100/80 flex items-center justify-center text-emerald-800">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-slate-800">
                      الرمز الحالي المسجل للطالب (PIN القديم):
                    </span>
                    <span className="text-[11px] text-slate-500">
                      الرمز المعتمد حالياً في النظام لدخول هذا الطالب
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {originalPin ? (
                    <>
                      <span className="font-mono text-base font-black tracking-widest text-emerald-950 bg-emerald-100 px-3 py-1 rounded-xl border border-emerald-300 shadow-xs">
                        {originalPin}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyPin(originalPin)}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-emerald-800 transition-colors cursor-pointer"
                        title="نسخ الرمز القديم"
                      >
                        {copied ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </>
                  ) : (
                    <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                      تم اقتراح رمز جديد أدناه (حساب قديم بدون PIN)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* 2. حقل تعديل أو توليد رمز دخول (PIN) جديد */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-800">
                  تعديل الرمز أو تعيين رمز جديد <span className="text-red-500">*</span>
                </label>
                {isPinChanged && originalPin && (
                  <button
                    type="button"
                    onClick={handleRestoreOriginalPin}
                    className="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>استعادة الرمز القديم ({originalPin})</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    maxLength={4}
                    value={studentPin}
                    onChange={(e) => setStudentPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="1234"
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-300 bg-white pr-10 pl-3.5 py-2.5 text-base font-mono font-bold tracking-widest text-center text-emerald-900 focus:border-[#1C4B33] focus:outline-none focus:ring-2 focus:ring-[#1C4B33]/20 shadow-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={generateRandomPin}
                  className="px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-100 text-emerald-900 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer shrink-0"
                  title="توليد رمز جديد عشوائي"
                >
                  <Dice5 className="w-4 h-4 text-emerald-700" />
                  <span>توليد جديد</span>
                </button>
              </div>

              {/* رسالة الحالة عند تغيير رمز الدخول (PIN) */}
              {isPinChanged && (
                <div className="mt-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-medium flex items-center gap-1.5 animate-in fade-in">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    سيتم استبدال الرمز القديم{' '}
                    <strong className="font-mono font-bold">({originalPin || 'لا يوجد'})</strong> بالرمز الجديد{' '}
                    <strong className="font-mono font-bold">({studentPin})</strong> عند الحفظ.
                  </span>
                </div>
              )}
            </div>

            {/* 3. محدد ولي الأمر (اختياري) */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center justify-between">
                <span>ولي الأمر المرتبط (اختياري)</span>
                <span className="text-[11px] text-slate-400 font-normal">اختياري</span>
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1C4B33] focus:outline-none focus:ring-2 focus:ring-[#1C4B33]/20 shadow-xs text-right cursor-pointer"
              >
                <option value="">-- بدون ولي أمر مسجل حالياً --</option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.phone ? `(${p.phone})` : ''}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-500">
                يسمح لولي الأمر بمتابعة مستوى الطالب وتسميعه من خلال بوابة الأسرة (Family Hub).
              </p>
            </div>



            {/* خيار متقدم لتبديل البريد الإلكتروني للطالب */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowAdvancedEmail(!showAdvancedEmail)}
                className="text-xs font-medium text-emerald-800 hover:text-emerald-950 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>البريد الإلكتروني الداخلي للطالب (خيارات متقدمة)</span>
                {showAdvancedEmail ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {showAdvancedEmail && (
                <div className="mt-2.5 p-3 rounded-xl bg-white border border-emerald-200/80 space-y-1.5 animate-in fade-in">
                  <label className="block text-xs font-bold text-slate-700">
                    البريد الإلكتروني المسجل في النظام
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-[#1C4B33] focus:outline-none focus:ring-2 focus:ring-[#1C4B33]/20 font-mono text-left"
                    placeholder="student@bayan.local"
                  />
                  <p className="text-[11px] text-slate-400">
                    يستخدم داخلياً للربط فقط ولا يلزم الطالب استخدامه لتسجيل الدخول.
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* قسم الموظفين */
          <div className="space-y-3.5 animate-in fade-in duration-200">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                البريد الإلكتروني المهني <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1C4B33] focus:outline-none focus:ring-2 focus:ring-[#1C4B33]/20 shadow-xs text-left font-mono"
                placeholder="user@bayan.com"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                رقم الهاتف للتواصل (اختياري)
              </label>
              <input
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1C4B33] focus:outline-none focus:ring-2 focus:ring-[#1C4B33]/20 shadow-xs text-left font-mono"
                placeholder="0599000000"
              />
            </div>

            {/* مربع اختيار إعادة تعيين كلمة المرور للموظفين */}
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-1.5">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={resetPasswordToDefault}
                  onChange={(e) => setResetPasswordToDefault(e.target.checked)}
                  className="w-4 h-4 rounded text-[#1C4B33] focus:ring-[#1C4B33]"
                />
                <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-700" />
                  إعادة ضبط كلمة المرور إلى الافتراضية (Bayan@123456)
                </span>
              </label>
              <p className="text-[11px] text-amber-800 pr-6">
                عند التفعيل، سيُطلب من العضو تغيير كلمة المرور عند أول تسجيل دخول له.
              </p>
            </div>
          </div>
        )}

        {/* أزرار إجراءات النافذة */}
        <div className="pt-4 flex items-center justify-end gap-2.5 border-t border-slate-100 mt-6">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={onClose}
            className="rounded-xl px-4 text-xs font-bold"
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
            className="rounded-xl px-5 text-xs font-bold bg-[#1C4B33] hover:bg-[#163E2A] text-white shadow-md shadow-[#1C4B33]/20"
          >
            حفظ التعديلات
          </Button>
        </div>
      </form>
    </Modal>
  );
};
