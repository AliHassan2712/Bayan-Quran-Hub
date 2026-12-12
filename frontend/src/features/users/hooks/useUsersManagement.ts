'use client';

import { useState, useCallback } from 'react';
import {
  ManagedUser,
  RoleCounts,
  UpdateUserData,
} from '../types/user.types';
import { userService } from '../services/user.service';
import { UserRole, ROLE_LABELS, useDataTable } from '@/shared';

const INITIAL_FILTERS = { role: 'ALL' };

export const useUsersManagement = (enabled: boolean = true) => {
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchUsers = useCallback(
    (params: any) => userService.getUsers(params),
    []
  );

  // خطاف DataTable العام لإدارة البحث وتأخير الإدخال (debounce) والمرشحات وترقيم الصفحات
  const {
    items: users,
    pagination,
    extraData,
    isLoading,
    error: errorMessage,
    searchTerm,
    setSearchTerm,
    filters,
    setFilter,
    currentPage,
    setPage,
    refetch,
  } = useDataTable<ManagedUser, { role: string }>({
    fetcher: fetchUsers,
    initialFilters: INITIAL_FILTERS,
    enabled,
  });

  const selectedRole = filters.role || 'ALL';
  const setSelectedRole = (role: string) => setFilter('role', role);
  const counts = extraData.counts as RoleCounts | undefined;

  // حالات النوافذ المنبثقة
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [userToEdit, setUserToEdit] = useState<ManagedUser | null>(null);
  const [userToDelete, setUserToDelete] = useState<ManagedUser | null>(null);

  // الإجراءات
  const handleToggleStatus = async (userId: string) => {
    try {
      await userService.toggleUserStatus(userId);
      await refetch();
      setSuccessMessage('تم تعديل حالة الحساب بنجاح');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setTimeout(() => setSuccessMessage(null), 4000);
    }
  };

  const handleUpdateUser = async (userId: string, data: UpdateUserData) => {
    try {
      await userService.updateUser(userId, data);
      await refetch();
      setUserToEdit(null);
      setSuccessMessage('تم تحديث بيانات المستخدم بنجاح');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setTimeout(() => setSuccessMessage(null), 4000);
      throw err;
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      await userService.deleteUser(userId);
      if (users.length === 1 && currentPage > 1) {
        setPage(currentPage - 1);
      } else {
        await refetch();
      }
      setUserToDelete(null);
      setSuccessMessage('تم حذف المستخدم بنجاح');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      setTimeout(() => setSuccessMessage(null), 4000);
      throw err;
    }
  };

  const handleUserCreated = (userName: string, role: UserRole, studentPin?: string) => {
    if (role === UserRole.STUDENT && studentPin) {
      setSuccessMessage(`تم إنشاء حساب الطالب بنجاح: "${userName}" — رمز الدخول السريع (PIN): ${studentPin}`);
    } else {
      setSuccessMessage(`تم إصدار حساب جديد بنجاح: ${userName} (${ROLE_LABELS[role]})`);
    }
    setPage(1);
    refetch();
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  return {
    users,
    pagination,
    counts,
    isLoading,
    errorMessage,
    successMessage,
    // البحث والتصفية والترقيم
    searchTerm,
    setSearchTerm,
    selectedRole,
    setSelectedRole,
    currentPage,
    setCurrentPage: setPage,
    setPage,
    // نافذة الإنشاء
    isModalOpen: isCreateModalOpen,
    openModal: () => setIsCreateModalOpen(true),
    closeModal: () => setIsCreateModalOpen(false),
    onUserCreated: handleUserCreated,
    // نافذة التعديل
    userToEdit,
    openEditModal: (user: ManagedUser) => setUserToEdit(user),
    closeEditModal: () => setUserToEdit(null),
    onUpdateUser: handleUpdateUser,
    // نافذة الحذف
    userToDelete,
    openDeleteModal: (user: ManagedUser) => setUserToDelete(user),
    closeDeleteModal: () => setUserToDelete(null),
    onDeleteUser: handleDeleteUser,
    // الحالة والتحديث
    toggleStatus: handleToggleStatus,
    refreshUsers: refetch,
  };
};
