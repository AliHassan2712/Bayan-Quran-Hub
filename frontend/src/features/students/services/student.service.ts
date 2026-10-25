import { apiClient, API_ROUTES } from '@/shared';
import {
  StudentItem,
  StudentDetail,
  StudentsListResponse,
  AvailableStudentUser,
  EnrollStudentPayload,
  UpdateStudentPayload,
} from '../types/student.types';

export interface StudentFilters {
  enrollmentStatus?: string;
  currentLevel?: string;
  gender?: string;
  halaqahId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const studentService = {
  async getStudents(filters?: StudentFilters): Promise<StudentsListResponse> {
    const response = await apiClient.get<StudentsListResponse>(API_ROUTES.STUDENTS.LIST, {
      params: {
        enrollmentStatus:
          filters?.enrollmentStatus && filters.enrollmentStatus !== 'ALL'
            ? filters.enrollmentStatus
            : undefined,
        currentLevel:
          filters?.currentLevel && filters.currentLevel !== 'ALL'
            ? filters.currentLevel
            : undefined,
        gender:
          filters?.gender && filters.gender !== 'ALL'
            ? filters.gender
            : undefined,
        halaqahId:
          filters?.halaqahId && filters.halaqahId !== 'ALL'
            ? filters.halaqahId
            : undefined,
        search: filters?.search?.trim() || undefined,
        page: filters?.page,
        limit: filters?.limit,
      },
    });

    const rawData = response.data || (response as any);
    const rawItems = rawData?.items || rawData?.students || [];
    const items = rawItems.map((s: any) => ({
      ...s,
      id: s.id || s._id,
    }));
    const totalCount = rawData?.pagination?.totalItems ?? items.length;

    return {
      items,
      students: items,
      pagination: rawData?.pagination ?? {
        totalItems: totalCount,
        totalPages: 1,
        currentPage: 1,
        limit: 10,
        hasNextPage: false,
        hasPrevPage: false,
      },
      metrics: rawData?.metrics,
    };
  },

  async getStudentById(id: string): Promise<StudentDetail> {
    const response = await apiClient.get<any>(API_ROUTES.STUDENTS.DETAIL(id));
    const rawData = response.data || (response as any);
    const student = rawData && 'student' in rawData ? rawData.student : rawData;
    if (!student) {
      throw new Error(response.message || 'سجل الطالب غير موجود');
    }
    return {
      ...student,
      id: student.id || student._id,
    } as StudentDetail;
  },

  async getStudentByUserId(userId: string): Promise<StudentDetail | null> {
    try {
      const response = await apiClient.get<any>(API_ROUTES.STUDENTS.BY_USER(userId));
      const rawData = response.data || (response as any);
      const student = rawData && 'student' in rawData ? rawData.student : rawData;
      if (!student) return null;
      return {
        ...student,
        id: student.id || student._id,
      } as StudentDetail;
    } catch {
      return null;
    }
  },

  async getStudentsByHalaqah(halaqahId: string): Promise<StudentItem[]> {
    const response = await apiClient.get<any>(API_ROUTES.STUDENTS.BY_HALAQAH(halaqahId));
    const rawData = response.data || (response as any);
    const list = Array.isArray(rawData) ? rawData : rawData?.students || [];
    return list.map((s: any) => ({
      ...s,
      id: s.id || s._id,
    }));
  },

  async getStudentsByParent(parentId: string): Promise<StudentItem[]> {
    const response = await apiClient.get<any>(API_ROUTES.STUDENTS.BY_PARENT(parentId));
    const rawData = response.data || (response as any);
    const list = Array.isArray(rawData) ? rawData : rawData?.students || [];
    return list.map((s: any) => ({
      ...s,
      id: s.id || s._id,
      halaqah: s.halaqah || s.currentHalaqah || null,
      user: s.user
        ? {
            ...s.user,
            id: s.user.id || s.user._id,
          }
        : null,
    }));
  },

  async getAvailableStudents(): Promise<AvailableStudentUser[]> {
    const response = await apiClient.get<any>(API_ROUTES.STUDENTS.AVAILABLE_USERS);
    const rawData = response.data || (response as any);
    if (Array.isArray(rawData)) return rawData;
    return rawData?.availableUsers || [];
  },

  async enrollStudent(payload: EnrollStudentPayload): Promise<StudentDetail> {
    const response = await apiClient.post<any>(API_ROUTES.STUDENTS.CREATE, payload);
    const rawData = response.data || (response as any);
    if (rawData && 'student' in rawData) {
      return rawData.student;
    }
    if (!rawData) {
      throw new Error(response.message || 'فشل إلحاق الطالب بالحلقة');
    }
    return rawData as StudentDetail;
  },

  async updateStudent(id: string, payload: UpdateStudentPayload): Promise<StudentDetail> {
    const response = await apiClient.put<any>(API_ROUTES.STUDENTS.UPDATE(id), payload);
    const rawData = response.data || (response as any);
    if (rawData && 'student' in rawData) {
      return rawData.student;
    }
    if (!rawData) {
      throw new Error(response.message || 'فشل تحديث بيانات الطالب الأكاديمية');
    }
    return rawData as StudentDetail;
  },

  async deleteStudent(id: string): Promise<string> {
    const response = await apiClient.delete(API_ROUTES.STUDENTS.DELETE(id));
    return response.message || 'تم حذف سجل الطالب بنجاح';
  },
};
