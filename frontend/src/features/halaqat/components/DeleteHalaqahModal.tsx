'use client';

import React, { useState } from 'react';
import { Halaqah } from '../types/halaqah.types';
import { Modal, Button } from '@/shared';
import { AlertTriangle } from 'lucide-react';

interface DeleteHalaqahModalProps {
  halaqah: Halaqah | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (id: string) => Promise<void>;
}

export const DeleteHalaqahModal: React.FC<DeleteHalaqahModalProps> = ({
  halaqah,
  isOpen,
  onClose,
  onConfirm,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!halaqah) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    setError(null);
    try {
      await onConfirm(halaqah.id);
      onClose();
    } catch (err: any) {
      setError(err.message || 'فشل حذف الحلقة');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="تأكيد حذف الحلقة القرآنية"
      description="يرجى قراءة التنبيه قبل المتابعة في هذا الإجراء"
      maxWidth="sm"
    >
      <div className="space-y-4 pt-2">
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs sm:text-sm space-y-2">
          <div className="flex items-center gap-2 font-bold text-rose-700">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>تحذير لا رجعة فيه</span>
          </div>
          <p>
            أنت على وشك حذف الحلقة القرآنية{' '}
            <strong className="font-extrabold text-slate-900">
              «{halaqah.name}»
            </strong>
            . سيؤدي هذا الإجراء إلى حذف جدول مواعيدها وسجلاتها المرتبطة.
          </p>
          {halaqah.currentEnrolledCount > 0 && (
            <p className="text-rose-700 font-bold">
              تنبيه: يوجد {halaqah.currentEnrolledCount} طلاب مقيدين في هذه الحلقة. يجب نقل الطلاب أو إلغاء تسكينهم أولاً.
            </p>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-100 text-rose-900 text-xs font-bold">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isDeleting}
          >
            إلغاء
          </Button>

          <Button
            type="button"
            variant="danger"
            onClick={handleDelete}
            isLoading={isDeleting}
          >
            تأكيد الحذف نهائياً
          </Button>
        </div>
      </div>
    </Modal>
  );
};
