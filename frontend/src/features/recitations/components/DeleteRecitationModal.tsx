'use client';

import React, { useState } from 'react';
import { RecitationSessionItem } from '../types/recitation.types';
import { Modal, Button } from '@/shared';
import { AlertTriangle, Trash2 } from 'lucide-react';

interface DeleteRecitationModalProps {
  session: RecitationSessionItem | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (id: string) => Promise<void>;
}

export const DeleteRecitationModal: React.FC<DeleteRecitationModalProps> = ({
  session,
  isOpen,
  onClose,
  onConfirm,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!session) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    setError(null);
    try {
      await onConfirm(session.id);
      onClose();
    } catch (err: any) {
      setError(err.message || 'فشل في حذف جلسة التسميع');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="تأكيد حذف جلسة التسميع"
      maxWidth="md"
    >
      <div className="space-y-4">
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
            {error}
          </div>
        )}

        <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200/80 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-black text-rose-900">
              هل أنت متأكد من حذف هذه الجلسة؟
            </h4>
            <p className="text-xs text-rose-700/90 leading-relaxed">
              سيتم حذف سجل التسميع الخاص بالطالب{' '}
              <strong>{session.student?.name || 'المحدد'}</strong> لمقطع (
              {session.fromSurah} إلى {session.toSurah}) نهائياً من قاعدة البيانات.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isDeleting}
            className="text-xs"
          >
            إلغاء
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={handleDelete}
            isLoading={isDeleting}
            className="text-xs bg-rose-600 hover:bg-rose-700 text-white"
          >
            <Trash2 className="w-3.5 h-3.5 ml-1.5" />
            <span>نعم، حذف الجلسة</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
};
