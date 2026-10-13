import { apiClient, API_ROUTES } from '@/shared';
import { ManagedUser, UserFilters } from '../types/user.types';
import { CreateUserFormData } from '../schemas/user.schema';

export const userService = {
  async getUsers(filters?: UserFilters): Promise<ManagedUser[]> {
    const response = await apiClient.get<ManagedUser[]>(API_ROUTES.USERS.LIST, {
      params: {
        role: filters?.role,
        search: filters?.search,
        isActive: filters?.isActive,
      },
    });
    return response.data ?? [];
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
};
