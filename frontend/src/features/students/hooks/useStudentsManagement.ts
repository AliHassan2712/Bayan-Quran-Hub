'use client';

import { useState, useCallback, useEffect } from 'react';
import {
  StudentItem,
  StudentDetail,
  StudentMetrics,
  AvailableStudentUser,
  EnrollStudentPayload,
  UpdateStudentPayload,
} from '../types/student.types';
import { studentService } from '../services/student.service';
import { halaqahService, Halaqah } from '@/features/halaqat';
import { userService, ManagedUser } from '@/features/users';
import { useDataTable, UserRole } from '@/shared';
import { useAuthSession } from '@/features/auth';

const INITIAL_FILTERS = {
  enrollmentStatus: 'ALL',
  currentLevel: 'ALL',
  gender: 'ALL',
  halaqahId: 'ALL',
};

export const useStudentsManagement = (enabled: boolean = true) => {
  const { user } = useAuthSession();
  const canManage = user?.role === UserRole.ADMIN || user?.role === UserRole.REGISTRAR;

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // حالات النوافذ المنبثقة
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [studentToEdit, setStudentToEdit] = useState<StudentItem | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<StudentItem | null>(null);

  // بيانات مساعدة للقوائم المنسدلة
  const [availableUsers, setAvailableUsers] = useState<AvailableStudentUser[]>([]);
  const [activeHalaqat, setActiveHalaqat] = useState<Halaqah[]>([]);
  const [parents, setParents] = useState<ManagedUser[]>([]);
  const [isLoadingAuxData, setIsLoadingAuxData] = useState(false);

  // دالة جلب مستقرة لخطاف useDataTable الشامل
  const fetchStudents = useCallback(
    (params: any) => studentService.getStudents(params),
    []
  );

  const {
    items: students,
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
  } = useDataTable<StudentItem, typeof INITIAL_FILTERS>({
    fetcher: fetchStudents,
    initialFilters: INITIAL_FILTERS,
    enabled,
  });

  const selectedStatus = filters.enrollmentStatus || 'ALL';
  const setSelectedStatus = (status: string) => setFilter('enrollmentStatus', status);

  const selectedLevel = filters.currentLevel || 'ALL';
  const setSelectedLevel = (level: string) => setFilter('currentLevel', level);

  const selectedHalaqah = filters.halaqahId || 'ALL';
  const setSelectedHalaqah = (hId: string) => setFilter('halaqahId', hId);

  const metrics = extraData.metrics as StudentMetrics | undefined;

  // تحميل البيانات المساعدة (الحلقات، أولياء الأمور، حسابات الطلاب المتاحة)
  const loadAuxData = useCallback(async () => {
    if (!enabled) return;
    setIsLoadingAuxData(true);
    try {
      const halaqatPromise = halaqahService
        .getHalaqat({ status: 'ACTIVE', limit: 100 })
        .then((res) => res.items || res.halaqat || [])
        .catch(() => []);

      if (canManage) {
        const [availStudentsRes, halaqatRes, parentsRes] = await Promise.all([
          studentService.getAvailableStudents().catch(() => []),
          halaqatPromise,
          userService
            .getUsers({ role: UserRole.PARENT, limit: 100 })
            .then((res) => res.users || [])
            .catch(() => []),
        ]);
        setAvailableUsers(availStudentsRes);
        setActiveHalaqat(halaqatRes);
        setParents(parentsRes);
      } else {
        const halaqatRes = await halaqatPromise;
        setActiveHalaqat(halaqatRes);
      }
    } catch (err) {
      console.error('Failed to load auxiliary data for student management:', err);
    } finally {
      setIsLoadingAuxData(false);
    }
  }, [enabled, canManage]);

  useEffect(() => {
    loadAuxData();
  }, [loadAuxData]);

  // إجراءات الإنشاء والتعديل والحذف
  const handleEnrollStudent = async (payload: EnrollStudentPayload) => {
    try {
      const enrolled = await studentService.enrollStudent(payload);
      setIsEnrollModalOpen(false);
      setSuccessMessage(
        enrolled.halaqah?.name
          ? `تم تسجيل الطالب بنجاح وإلحاقه في حلقة "${enrolled.halaqah.name}"`
          : 'تم تسجيل الطالب بنجاح وحفظ ملفه الأكاديمي'
      );
      setPage(1);
      refetch();
      loadAuxData();
    } catch (err: any) {
      throw err;
    }
  };

  const handleUpdateStudent = async (id: string, payload: UpdateStudentPayload) => {
    try {
      const updated = await studentService.updateStudent(id, payload);
      setStudentToEdit(null);
      setSuccessMessage('تم تحديث بيانات الطالب الأكاديمية بنجاح');
      refetch();
      loadAuxData();
    } catch (err: any) {
      throw err;
    }
  };

  const handleDeleteStudent = async (id: string) => {
    try {
      const msg = await studentService.deleteStudent(id);
      setStudentToDelete(null);
      setSuccessMessage(msg);
      refetch();
      loadAuxData();
    } catch (err: any) {
      throw err;
    }
  };

  return {
    students,
    pagination,
    metrics,
    isLoading,
    errorMessage,
    searchTerm,
    setSearchTerm,
    filters,
    setFilter,
    selectedStatus,
    setSelectedStatus,
    selectedLevel,
    setSelectedLevel,
    selectedHalaqah,
    setSelectedHalaqah,
    currentPage,
    setPage,
    refetch,
    // وضع العرض
    viewMode,
    setViewMode,
    // النوافذ المنبثقة
    isEnrollModalOpen,
    setIsEnrollModalOpen,
    studentToEdit,
    setStudentToEdit,
    studentToDelete,
    setStudentToDelete,
    // بيانات مساعدة
    availableUsers,
    activeHalaqat,
    parents,
    isLoadingAuxData,
    loadAuxData,
    // معالجات الأحداث
    handleEnrollStudent,
    handleUpdateStudent,
    handleDeleteStudent,
    // الإشعارات
    successMessage,
    setSuccessMessage,
  };
};
