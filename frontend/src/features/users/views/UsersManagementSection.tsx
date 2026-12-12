'use client';

import React from 'react';
import {
  Users,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { ManagedUser, PaginationMeta, RoleCounts } from '../types/user.types';
import { UsersTable } from '../components/UsersTable';
import { UserRole } from '@/shared';

interface UsersManagementSectionProps {
  users: ManagedUser[];
  pagination: PaginationMeta;
  counts?: RoleCounts;
  isLoading: boolean;
  errorMessage: string | null;
  successMessage: string | null;
  isAdmin: boolean;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedRole: string;
  onRoleChange: (role: string) => void;
  onPageChange: (page: number) => void;
  onOpenCreateModal: () => void;
  onToggleStatus: (userId: string) => void;
  onEdit?: (user: ManagedUser) => void;
  onDelete?: (user: ManagedUser) => void;
}

export const UsersManagementSection: React.FC<UsersManagementSectionProps> = ({
  users,
  pagination,
  counts,
  isLoading,
  errorMessage,
  successMessage,
  isAdmin,
  searchTerm,
  onSearchChange,
  selectedRole,
  onRoleChange,
  onPageChange,
  onOpenCreateModal,
  onToggleStatus,
  onEdit,
  onDelete,
}) => {
  // استخدام الإحصائيات من الخادم إن وُجدت، وإلا حسابها من ترقيم الصفحات أو القائمة الحالية
  const totalCount = counts?.ALL ?? pagination.totalUsers;
  const activeCount = counts?.active ?? users.filter((u) => u.isActive).length;
  const teachersCount = counts?.[UserRole.TEACHER] ?? users.filter((u) => u.role === UserRole.TEACHER).length;
  const managementCount =
    counts !== undefined
      ? (counts[UserRole.ADMIN] ?? 0) + (counts[UserRole.SUPERVISOR] ?? 0)
      : users.filter(
          (u) => u.role === UserRole.ADMIN || u.role === UserRole.SUPERVISOR
        ).length;

  return (
    <div className="space-y-6">
      {/* 1. ترويسة الصفحة */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Users className="w-6 h-6 text-bayan-olive-900" />
            <span>إدارة الكادر والمستخدمين</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            إدارة الحسابات المعتمدة والصلاحيات للمشايخ، المشرفين، الإدارة، وأولياء الأمور
          </p>
        </div>

        <button
          onClick={onOpenCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-bayan-olive-900 hover:bg-bayan-olive-950 text-white text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer shrink-0"
        >
          <UserPlus className="w-4 h-4 text-bayan-gold-400" />
          <span>إضافة مستخدم جديد</span>
        </button>
      </div>

      {/* 2. إشعار النجاح */}
      {successMessage && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold flex items-center gap-2.5 animate-in fade-in"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* 3. إشعار الخطأ */}
      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-bold flex items-center gap-2.5 animate-in fade-in"
        >
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 4. بطاقات مؤشرات المستخدمين الأربع العلوية */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">إجمالي الحسابات</span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
            {totalCount}
          </div>
          <p className="text-xs text-slate-400">حسابات مسجلة ومعتمدة</p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">الحسابات النشطة</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 font-sans tracking-tight">
            {activeCount}
          </div>
          <p className="text-xs text-slate-400">حسابات مفعلة وجاهزة للدخول</p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">المعلمون والمحفّظون</span>
            <div className="w-8 h-8 rounded-xl bg-bayan-gold-50 text-bayan-gold-700 flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-sans tracking-tight">
            {teachersCount}
          </div>
          <p className="text-xs text-slate-400">مشايخ تحفيظ وتجويد</p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">الإدارة والإشراف</span>
            <div className="w-8 h-8 rounded-xl bg-bayan-olive-50 text-bayan-olive-800 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-bayan-olive-900 font-sans tracking-tight">
            {managementCount}
          </div>
          <p className="text-xs text-slate-400">إشراف عام وتربوي</p>
        </div>
      </div>

      {/* 5. البطاقة الرئيسية التي تحتوي على جدول المستخدمين */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200/80 shadow-2xs">
        <UsersTable
          users={users}
          pagination={pagination}
          counts={counts}
          isLoading={isLoading}
          searchTerm={searchTerm}
          onSearchChange={onSearchChange}
          selectedRole={selectedRole}
          onRoleChange={onRoleChange}
          onPageChange={onPageChange}
          onToggleStatus={isAdmin ? onToggleStatus : undefined}
          onEdit={onEdit}
          onDelete={isAdmin ? onDelete : undefined}
        />
      </div>
    </div>
  );
};
