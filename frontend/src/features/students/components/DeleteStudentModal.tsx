'use client';

import React, { useState } from 'react';
import { StudentItem } from '../types/student.types';
import { Modal, Button } from '@/shared';
import { AlertTriangle } from 'lucide-react';

interface DeleteStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: StudentItem | null;
  onConfirm: (id: string) => Promise<void>;
}

export const DeleteStudentModal: React.FC<DeleteStudentModalProps> = ({
  isOpen,
  onClose,
  student,
  onConfirm,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!student) return null;

  const handleDelete = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await onConfirm(student.id);
      onClose();
    } catch (err: any) {
      setError(
        err.response?.data?.message || err.message || 'فشل في حذف سجل الطالب'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="تأكيد حذف الملف الأكاديمي للطالب"
      description="يرجى توخي الحذر قبل تأكيد هذا الإجراء."
      maxWidth="md"
    >
      <div className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200">
            {error}
          </div>
        )}

        <div className="p-4 bg-red-50/70 border border-red-200/80 rounded-2xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-xs text-red-800 space-y-1">
            <p className="font-bold">
              هل أنت متأكد من حذف السجل الأكاديمي للطالب «{student.user?.name}»؟
            </p>
            <p className="text-[11px] leading-relaxed text-red-700">
              سيتم فك ارتباط الطالب بالحلقة «{student.halaqah?.name || 'غير محددة'}»
              وإعادة شاغر في طاقتها الاستيعابية، مع حذف سجلات التسميع المرتبطة بهذا
              الملف.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isLoading}
          >
            إلغاء
          </Button>

          <Button
            type="button"
            variant="danger"
            size="sm"
            isLoading={isLoading}
            onClick={handleDelete}
          >
            نعم، احذف السجل
          </Button>
        </div>
      </div>
    </Modal>
  );
};
