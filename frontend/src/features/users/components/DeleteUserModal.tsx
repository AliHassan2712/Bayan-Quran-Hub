'use client';

import React, { useState } from 'react';
import { ManagedUser } from '../types/user.types';
import { Modal, Button, ROLE_LABELS } from '@/shared';
import { AlertTriangle } from 'lucide-react';

interface DeleteUserModalProps {
  user: ManagedUser | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (userId: string) => Promise<void>;
}

export const DeleteUserModal: React.FC<DeleteUserModalProps> = ({
  user,
  isOpen,
  onClose,
  onConfirm,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    setError(null);
    try {
      await onConfirm(user.id);
      onClose();
    } catch (err: any) {
      setError(err.message || 'فشل حذف المستخدم');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="تأكيد حذف الحساب"
      description="يرجى الانتباه قبل المتابعة في هذا الإجراء"
      maxWidth="sm"
    >
      <div className="space-y-4">
        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2 animate-in fade-in"
          >
            <span>{error}</span>
          </div>
        )}

        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-rose-100 text-rose-700 shrink-0 mt-0.5">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-rose-950">
              أنت على وشك حذف حساب: {user.name}
            </p>
            <p className="text-[11px] text-rose-700 mt-1">
              الدور: <strong>{ROLE_LABELS[user.role]}</strong> • البريد: {user.email}
            </p>
            <p className="text-[11px] text-rose-800 mt-1.5 font-medium">
              سيتم إزالة هذا الحساب نهائياً من قاعدة بيانات المركز، ولن يتمكن صاحبه من تسجيل الدخول.
            </p>
          </div>
        </div>

        <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isDeleting}>
            تراجع
          </Button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {isDeleting ? 'جاري الحذف...' : 'نعم، احذف الحساب نهائياً'}
          </button>
        </div>
      </div>
    </Modal>
  );
};
