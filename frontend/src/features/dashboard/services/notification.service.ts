import { apiClient, API_ROUTES } from '@/shared';
import { NotificationsResponse } from '../types/dashboard.types';

export const notificationService = {
  async getNotifications(): Promise<NotificationsResponse> {
    const response = await apiClient.get<NotificationsResponse>(
      API_ROUTES.NOTIFICATIONS.LIST
    );
    return response.data || (response as any);
  },

  async markAsRead(id: string): Promise<void> {
    await apiClient.patch(API_ROUTES.NOTIFICATIONS.MARK_READ(id), {});
  },

  async markAllAsRead(): Promise<void> {
    await apiClient.patch(API_ROUTES.NOTIFICATIONS.MARK_ALL_READ, {});
  },

  async sendNotification(payload: {
    targetType: 'STUDENT' | 'PARENT' | 'ADMINISTRATION';
    recipientId?: string;
    title: string;
    message: string;
    type?: string;
    link?: string;
  }): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.post<{ success: boolean; message: string }>(
      API_ROUTES.NOTIFICATIONS.SEND,
      payload
    );
    return response.data || (response as any);
  },
};
