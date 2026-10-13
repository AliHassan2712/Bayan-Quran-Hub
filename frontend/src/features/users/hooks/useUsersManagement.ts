'use client';

import { useState, useEffect, useCallback } from 'react';
import { ManagedUser, UserFilters } from '../types/user.types';
import { userService } from '../services/user.service';
import { UserRole, ROLE_LABELS } from '@/shared';

export const useUsersManagement = (enabled: boolean = true) => {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const fetchUsers = useCallback(async (filters?: UserFilters) => {
    if (!enabled) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await userService.getUsers(filters);
      setUsers(data);
    } catch (err: any) {
      setErrorMessage(err.message || 'فشل تحميل قائمة المستخدمين');
    } finally {
      setIsLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (enabled) {
      fetchUsers();
    }
  }, [enabled, fetchUsers]);

  const handleToggleStatus = async (userId: string) => {
    try {
      await userService.toggleUserStatus(userId);
      await fetchUsers();
    } catch (err: any) {
      setErrorMessage(err.message || 'فشل تعديل حالة الحساب');
    }
  };

  const handleUserCreated = (userName: string, role: UserRole) => {
    setSuccessMessage(`تم إصدار حساب جديد بنجاح: ${userName} (${ROLE_LABELS[role]})`);
    fetchUsers();
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  return {
    users,
    isLoading,
    errorMessage,
    successMessage,
    isModalOpen,
    openModal: () => setIsModalOpen(true),
    closeModal: () => setIsModalOpen(false),
    toggleStatus: handleToggleStatus,
    onUserCreated: handleUserCreated,
    refreshUsers: fetchUsers,
  };
};
