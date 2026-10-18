import { apiClient, API_ROUTES } from '@/shared';
import { DashboardStatsResponse } from '../types/dashboard.types';

export const dashboardService = {
  async getStats(): Promise<DashboardStatsResponse> {
    const response = await apiClient.get<DashboardStatsResponse>(
      API_ROUTES.DASHBOARD.STATS
    );
    return response.data || (response as any);
  },
};
