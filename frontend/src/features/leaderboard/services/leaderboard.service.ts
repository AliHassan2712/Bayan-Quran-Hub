import { apiClient } from '@/shared';
import { API_ROUTES } from '@/shared/constants/routes.constant';
import { LeaderboardResponseData } from '../types/leaderboard.types';

export const leaderboardService = {
  /**
   * Fetches top-rated students honor roll
   */
  async getLeaderboard(
    gender: 'MALE' | 'FEMALE' = 'MALE',
    period: 'MONTHLY' | 'ALL_TIME' = 'MONTHLY',
    limit: number = 10,
    halaqahId?: string
  ): Promise<LeaderboardResponseData> {
    const params = new URLSearchParams({
      gender,
      period,
      limit: String(limit),
    });

    if (halaqahId && halaqahId !== 'ALL') {
      params.append('halaqahId', halaqahId);
    }

    const url = `${API_ROUTES.LEADERBOARD.GET}?${params.toString()}`;
    const response = await apiClient.get<LeaderboardResponseData>(url);

    if (!response.data) {
      throw new Error(response.message || 'فشل في جلب بيانات لوحة الشرف والمتفوقين');
    }

    return response.data;
  },
};
