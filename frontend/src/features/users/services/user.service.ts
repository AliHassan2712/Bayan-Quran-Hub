import { apiClient, API_ROUTES } from '@/shared';
import {
  ManagedUser,
  UserFilters,
  UpdateUserData,
  PaginatedUsersResponse,
} from '../types/user.types';
import { CreateUserFormData } from '../schemas/user.schema';

export const userService = {
  async getUsers(filters?: UserFilters): Promise<PaginatedUsersResponse> {
    const response = await apiClient.get<PaginatedUsersResponse>(API_ROUTES.USERS.LIST, {
      params: {
        role: filters?.role && filters.role !== 'ALL' ? filters.role : undefined,
        search: filters?.search && filters.search.trim() ? filters.search.trim() : undefined,
        isActive: filters?.isActive,
        page: filters?.page,
        limit: filters?.limit,
      },
    });

    const data = response.data;
    const usersList = data?.users || data?.items || [];
    const totalCount =
      data?.pagination?.totalItems ?? data?.pagination?.totalUsers ?? usersList.length;

    return {
      items: usersList,
      users: usersList,
      pagination: data?.pagination ?? {
        totalItems: totalCount,
        totalPages: 1,
        currentPage: 1,
        limit: 10,
        hasNextPage: false,
        hasPrevPage: false,
      },
      counts: data?.counts,
    };
  },

  async getUserById(userId: string): Promise<ManagedUser> {
    const response = await apiClient.get<ManagedUser>(
      API_ROUTES.USERS.DETAIL(userId)
    );
    if (!response.data) {
      throw new Error(response.message || 'المستخدم غير موجود');
    }
    return response.data;
  },

  async createUser(payload: CreateUserFormData): Promise<ManagedUser> {
    const response = await apiClient.post<ManagedUser>(
      API_ROUTES.USERS.CREATE,
      payload
    );
    if (!response.data) {
      throw new Error(response.message || 'فشل إنشاء المستخدم');
    }
    return response.data;
  },

  async updateUser(userId: string, data: UpdateUserData): Promise<ManagedUser> {
    const response = await apiClient.put<ManagedUser>(
      API_ROUTES.USERS.UPDATE(userId),
      data
    );
    if (!response.data) {
      throw new Error(response.message || 'فشل تحديث بيانات المستخدم');
    }
    return response.data;
  },

  async deleteUser(userId: string): Promise<string> {
    const response = await apiClient.delete(
      API_ROUTES.USERS.DELETE(userId)
    );
    return response.message || 'تم حذف المستخدم بنجاح';
  },

  async toggleUserStatus(userId: string): Promise<{ id: string; isActive: boolean }> {
    const response = await apiClient.patch<{ id: string; isActive: boolean }>(
      API_ROUTES.USERS.TOGGLE_STATUS(userId)
    );
    if (!response.data) {
      throw new Error(response.message || 'فشل تعديل حالة الحساب');
    }
    return response.data;
  },

  async resetUserPassword(userId: string, newPassword: string): Promise<string> {
    const response = await apiClient.post(
      API_ROUTES.USERS.RESET_PASSWORD(userId),
      { newPassword }
    );
    return response.message || 'تم تحديث كلمة المرور بنجاح';
  },

  async getTeachers(): Promise<ManagedUser[]> {
    const response = await this.getUsers({
      role: 'TEACHER',
      limit: 100,
      isActive: true,
    });
    return response.users || response.items || [];
  },
};
