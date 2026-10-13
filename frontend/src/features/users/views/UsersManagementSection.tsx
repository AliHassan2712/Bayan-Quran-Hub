'use client';

import React from 'react';
import { Users, UserPlus, CheckCircle2, AlertCircle } from 'lucide-react';
import { Card, Button } from '@/shared';
import { ManagedUser } from '../types/user.types';
import { UsersTable } from '../components/UsersTable';

interface UsersManagementSectionProps {
  users: ManagedUser[];
  isLoading: boolean;
  errorMessage: string | null;
  successMessage: string | null;
  isAdmin: boolean;
  onOpenCreateModal: () => void;
  onToggleStatus: (userId: string) => void;
}

export const UsersManagementSection: React.FC<UsersManagementSectionProps> = ({
  users,
  isLoading,
  errorMessage,
  successMessage,
  isAdmin,
  onOpenCreateModal,
  onToggleStatus,
}) => {
  return (
    <Card className="p-6">
      {/* Success Notification */}
      {successMessage && (
        <div
          role="status"
          className="mb-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2 animate-in fade-in"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Error Notification */}
      {errorMessage && (
        <div
          role="alert"
          className="mb-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center gap-2 animate-in fade-in"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Section Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-bayan-olive-800" />
            <span>إدارة مستخدمي المركز (التسجيل المغلق)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            إضافة وتفعيل حسابات المشايخ، المشرفين، الطلاب، وأولياء الأمور
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={onOpenCreateModal}
          icon={<UserPlus className="w-4 h-4" />}
        >
          إضافة مستخدم جديد
        </Button>
      </div>

      {/* Table */}
      <UsersTable
        users={users}
        isLoading={isLoading}
        onToggleStatus={isAdmin ? onToggleStatus : undefined}
      />
    </Card>
  );
};
