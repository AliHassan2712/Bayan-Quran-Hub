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

const INITIAL_FILTERS = {
  enrollmentStatus: 'ALL',
  currentLevel: 'ALL',
  gender: 'ALL',
  halaqahId: 'ALL',
};

export const useStudentsManagement = (enabled: boolean = true) => {
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Modal states
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [studentToEdit, setStudentToEdit] = useState<StudentItem | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<StudentItem | null>(null);

  // Auxiliary data for dropdowns
  const [availableUsers, setAvailableUsers] = useState<AvailableStudentUser[]>([]);
  const [activeHalaqat, setActiveHalaqat] = useState<Halaqah[]>([]);
  const [parents, setParents] = useState<ManagedUser[]>([]);
  const [isLoadingAuxData, setIsLoadingAuxData] = useState(false);

  // Stable fetcher for universal useDataTable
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

  // Load auxiliary data (halaqat, parents, available student users)
  const loadAuxData = useCallback(async () => {
    if (!enabled) return;
    setIsLoadingAuxData(true);
    try {
      const [availStudentsRes, halaqatRes, parentsRes] = await Promise.all([
        studentService.getAvailableStudents().catch(() => []),
        halaqahService
          .getHalaqat({ status: 'ACTIVE', limit: 100 })
          .then((res) => res.items || [])
          .catch(() => []),
        userService
          .getUsers({ role: UserRole.PARENT, limit: 100 })
          .then((res) => res.users || [])
          .catch(() => []),
      ]);

      setAvailableUsers(availStudentsRes);
      setActiveHalaqat(halaqatRes);
      setParents(parentsRes);
    } catch (err) {
      console.error('Failed to load auxiliary data for student management:', err);
    } finally {
      setIsLoadingAuxData(false);
    }
  }, [enabled]);

  useEffect(() => {
    loadAuxData();
  }, [loadAuxData]);

  // CRUD Actions
  const handleEnrollStudent = async (payload: EnrollStudentPayload) => {
    try {
      const enrolled = await studentService.enrollStudent(payload);
      setIsEnrollModalOpen(false);
      setSuccessMessage(`تم إلحاق الطالب بنجاح في حلقة "${enrolled.halaqah?.name || ''}"`);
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
    // View mode
    viewMode,
    setViewMode,
    // Modals
    isEnrollModalOpen,
    setIsEnrollModalOpen,
    studentToEdit,
    setStudentToEdit,
    studentToDelete,
    setStudentToDelete,
    // Auxiliary data
    availableUsers,
    activeHalaqat,
    parents,
    isLoadingAuxData,
    loadAuxData,
    // Handlers
    handleEnrollStudent,
    handleUpdateStudent,
    handleDeleteStudent,
    // Notifications
    successMessage,
    setSuccessMessage,
  };
};
