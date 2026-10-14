'use client';

import React, { useState, useEffect } from 'react';
import { ManagedUser, UpdateUserData } from '../types/user.types';
import { Modal, Input, Button, UserRole, ROLE_LABELS } from '@/shared';
import { AlertCircle, KeyRound } from 'lucide-react';

interface EditUserModalProps {
  user: ManagedUser | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (userId: string, data: UpdateUserData) => Promise<void>;
}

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
  const [resetPasswordToDefault, setResetPasswordToDefault] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      setRole(user.role);
      setPhone(user.phone || '');
      setResetPasswordToDefault(false);
      setError(null);
    }
  }, [user]);

  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('الاسم مطلوب');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await onUpdate(user.id, {
        name: name.trim(),
        email: email.trim(),
        role,
        phone: phone.trim() || undefined,
        resetPasswordToDefault,
      });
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
      title="تعديل بيانات المستخدم"
      description={`تعديل معلومات وصلاحيات الحساب: ${user.name}`}
      maxWidth="md"
    >
      {error && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2 animate-in fade-in"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            الاسم الكامل
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-bayan-olive-700 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive-700/20"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            البريد الإلكتروني
          </label>
          <input
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-bayan-olive-700 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive-700/20 text-left font-mono"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            الدور والصلاحية في المركز
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-bayan-olive-700 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive-700/20 text-right cursor-pointer"
          >
            {Object.values(UserRole).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            رقم الهاتف
          </label>
          <input
            type="tel"
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-bayan-olive-700 focus:outline-hidden focus:ring-2 focus:ring-bayan-olive-700/20 text-left font-mono"
            placeholder="0599000000"
          />
        </div>

        {/* Reset Password to default option */}
        <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1.5">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={resetPasswordToDefault}
              onChange={(e) => setResetPasswordToDefault(e.target.checked)}
              className="w-4 h-4 rounded text-bayan-olive-800 focus:ring-bayan-olive-700"
            />
            <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-amber-700" />
              إعادة ضبط كلمة المرور إلى الافتراضية (Bayan@123456)
            </span>
          </label>
          <p className="text-[11px] text-amber-800 pr-6">
            عند التفعيل، سيُطلب من المستخدم إلزامياً تغيير كلمة المرور عند أول تسجيل دخول له.
          </p>
        </div>

        <div className="pt-4 flex items-center justify-end gap-2.5 border-t border-slate-100">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
            حفظ التعديلات
          </Button>
        </div>
      </form>
    </Modal>
  );
};
