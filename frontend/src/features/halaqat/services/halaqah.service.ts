import { apiClient, API_ROUTES } from '@/shared';
import {
  Halaqah,
  HalaqahFilters,
  PaginatedHalaqatResponse,
} from '../types/halaqah.types';
import { CreateHalaqahFormData, UpdateHalaqahFormData } from '../schemas/halaqah.schema';

export const halaqahService = {
  async getHalaqat(filters?: HalaqahFilters): Promise<PaginatedHalaqatResponse> {
    const response = await apiClient.get<PaginatedHalaqatResponse>(API_ROUTES.HALAQAT.LIST, {
      params: {
        status: filters?.status && filters.status !== 'ALL' ? filters.status : undefined,
        level: filters?.level && filters.level !== 'ALL' ? filters.level : undefined,
        gender: filters?.gender && filters.gender !== 'ALL' ? filters.gender : undefined,
        teacherId: filters?.teacherId && filters.teacherId !== 'ALL' ? filters.teacherId : undefined,
        search: filters?.search?.trim() || undefined,
        page: filters?.page,
        limit: filters?.limit,
      },
    });

    const data = response.data;
    const items = data?.items || data?.halaqat || [];
    const totalCount = data?.pagination?.totalItems ?? items.length;

    return {
      items,
      halaqat: items,
      pagination: data?.pagination ?? {
        totalItems: totalCount,
        totalPages: 1,
        currentPage: 1,
        limit: 10,
        hasNextPage: false,
        hasPrevPage: false,
      },
      metrics: data?.metrics,
    };
  },

  async getHalaqahById(id: string): Promise<Halaqah> {
    const response = await apiClient.get<Halaqah>(API_ROUTES.HALAQAT.DETAIL(id));
    if (!response.data) {
      throw new Error(response.message || 'الحلقة القرآنية غير موجودة');
    }
    return response.data;
  },

  async createHalaqah(data: CreateHalaqahFormData): Promise<Halaqah> {
    const response = await apiClient.post<Halaqah>(API_ROUTES.HALAQAT.CREATE, data);
    if (!response.data) {
      throw new Error(response.message || 'فشل إنشاء الحلقة القرآنية');
    }
    return response.data;
  },

  async updateHalaqah(id: string, data: UpdateHalaqahFormData): Promise<Halaqah> {
    const response = await apiClient.put<Halaqah>(API_ROUTES.HALAQAT.UPDATE(id), data);
    if (!response.data) {
      throw new Error(response.message || 'فشل تحديث بيانات الحلقة القرآنية');
    }
    return response.data;
  },

  async deleteHalaqah(id: string): Promise<string> {
    const response = await apiClient.delete(API_ROUTES.HALAQAT.DELETE(id));
    return response.message || 'تم حذف الحلقة القرآنية بنجاح';
  },

  async getTeacherAssignments(): Promise<Record<string, { halaqahId: string; halaqahName: string }>> {
    const response = await apiClient.get<Record<string, { halaqahId: string; halaqahName: string }>>(
      API_ROUTES.HALAQAT.ASSIGNED_TEACHERS
    );
    return response.data || {};
  },

  async getEligibleStudents(halaqahId: string): Promise<{
    halaqah: {
      id: string;
      name: string;
      gender: string;
      capacity: number;
      currentEnrolledCount: number;
      remainingSeats: number;
    };
    students: any[];
  }> {
    const response = await apiClient.get<any>(API_ROUTES.HALAQAT.ELIGIBLE_STUDENTS(halaqahId));
    const result = response.data || response;
    return {
      halaqah: result.halaqah || (result as any)?.data?.halaqah || {
        id: halaqahId,
        name: '',
        gender: 'MALE',
        capacity: 15,
        currentEnrolledCount: 0,
        remainingSeats: 15,
      },
      students: result.students || (result as any)?.data?.students || [],
    };
  },

  async assignStudents(halaqahId: string, studentIds: string[]): Promise<string> {
    const response = await apiClient.post<any>(
      API_ROUTES.HALAQAT.ASSIGN_STUDENTS(halaqahId),
      { studentIds }
    );
    return response.message || 'تم إلحاق الطلاب بالحلقة بنجاح';
  },
};
