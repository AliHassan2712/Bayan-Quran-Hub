'use client';

import { useState, useCallback, useEffect } from 'react';
import {
  Halaqah,
  HalaqatMetrics,
  HalaqahLevel,
} from '../types/halaqah.types';
import { halaqahService } from '../services/halaqah.service';
import { CreateHalaqahFormData, UpdateHalaqahFormData } from '../schemas/halaqah.schema';
import { useDataTable } from '@/shared';
import { userService, ManagedUser } from '@/features/users';
import { UserRole } from '@/shared';
import { useAuthSession } from '@/features/auth';

const INITIAL_FILTERS = {
  status: 'ALL',
  level: 'ALL',
  gender: 'ALL',
  teacherId: 'ALL',
};

export const useHalaqatManagement = (enabled: boolean = true) => {
  const { user } = useAuthSession();
  const canManage = user?.role === UserRole.ADMIN || user?.role === UserRole.REGISTRAR;

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [teachers, setTeachers] = useState<ManagedUser[]>([]);
  const [isLoadingTeachers, setIsLoadingTeachers] = useState(false);

  // وضع العرض: 'grid' (بطاقات) أو 'table' (جدول)
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // حالة النوافذ المنبثقة
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [halaqahToEdit, setHalaqahToEdit] = useState<Halaqah | null>(null);
  const [halaqahToDelete, setHalaqahToDelete] = useState<Halaqah | null>(null);

  // دالة جلب مستقرة لخطاف useDataTable العام
  const fetchHalaqat = useCallback(
    (params: any) => halaqahService.getHalaqat(params),
    []
  );

  const {
    items: halaqat,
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
  } = useDataTable<Halaqah, { status: string; level: string; gender: string; teacherId: string }>({
    fetcher: fetchHalaqat,
    initialFilters: INITIAL_FILTERS,
    enabled,
  });

  const selectedGender = filters.gender || 'ALL';
  const setSelectedGender = (gender: string) => setFilter('gender', gender);

  const selectedLevel = filters.level || 'ALL';
  const setSelectedLevel = (level: string) => setFilter('level', level);

  const selectedStatus = filters.status || 'ALL';
  const setSelectedStatus = (status: string) => setFilter('status', status);

  const metrics = extraData.metrics as HalaqatMetrics | undefined;

  const [teacherAssignments, setTeacherAssignments] = useState<
    Record<string, { halaqahId: string; halaqahName: string }>
  >({});

  // تحميل قائمة المعلمين للقوائم المنسدلة (للمديرين فقط)
  const fetchTeachers = useCallback(async () => {
    if (!enabled || !canManage) return;
    setIsLoadingTeachers(true);
    try {
      const [teacherList, assignments] = await Promise.all([
        userService.getTeachers().catch(() => []),
        halaqahService.getTeacherAssignments().catch(() => ({})),
      ]);
      setTeachers(teacherList || []);
      setTeacherAssignments(assignments || {});
    } catch (err) {
      console.error('Failed to load teachers for halaqat assignment:', err);
    } finally {
      setIsLoadingTeachers(false);
    }
  }, [enabled, canManage]);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  // إجراءات الإنشاء والتعديل والحذف
  const handleCreateHalaqah = async (data: CreateHalaqahFormData) => {
    try {
      const created = await halaqahService.createHalaqah(data);
      setIsCreateModalOpen(false);
      setSuccessMessage(`تم إنشاء "${created.name}" بنجاح`);
      setPage(1);
      await Promise.all([refetch(), fetchTeachers()]);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      throw err;
    }
  };

  const handleUpdateHalaqah = async (id: string, data: UpdateHalaqahFormData) => {
    try {
      await halaqahService.updateHalaqah(id, data);
      setHalaqahToEdit(null);
      setSuccessMessage('تم تحديث بيانات الحلقة القرآنية بنجاح');
      await Promise.all([refetch(), fetchTeachers()]);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      throw err;
    }
  };

  const handleDeleteHalaqah = async (id: string) => {
    try {
      await halaqahService.deleteHalaqah(id);
      setHalaqahToDelete(null);
      setSuccessMessage('تم حذف الحلقة القرآنية بنجاح');
      await fetchTeachers();
      if (halaqat.length === 1 && currentPage > 1) {
        setPage(currentPage - 1);
      } else {
        await refetch();
      }
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      throw err;
    }
  };

  return {
    halaqat,
    pagination,
    metrics,
    teachers,
    teacherAssignments,
    isLoadingTeachers,
    isLoading,
    errorMessage,
    successMessage,
    // البحث والتصفية والترقيم
    searchTerm,
    setSearchTerm,
    selectedGender,
    setSelectedGender,
    selectedLevel,
    setSelectedLevel,
    selectedStatus,
    setSelectedStatus,
    currentPage,
    setPage,
    // مبدّل طريقة العرض
    viewMode,
    setViewMode,
    // النوافذ المنبثقة
    isCreateModalOpen,
    openCreateModal: () => {
      fetchTeachers();
      setIsCreateModalOpen(true);
    },
    closeCreateModal: () => setIsCreateModalOpen(false),
    onCreateHalaqah: handleCreateHalaqah,
    halaqahToEdit,
    openEditModal: (h: Halaqah) => {
      fetchTeachers();
      setHalaqahToEdit(h);
    },
    closeEditModal: () => setHalaqahToEdit(null),
    onUpdateHalaqah: handleUpdateHalaqah,
    halaqahToDelete,
    openDeleteModal: (h: Halaqah) => setHalaqahToDelete(h),
    closeDeleteModal: () => setHalaqahToDelete(null),
    onDeleteHalaqah: handleDeleteHalaqah,
    refreshHalaqat: refetch,
  };
};
