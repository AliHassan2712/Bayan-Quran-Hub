import { apiClient, API_ROUTES } from '@/shared';
import { StudentJourneyData } from '../types/student-portal.types';

export const studentPortalService = {
  /**
   * Fetch 360 kid-friendly student journey, 30-Juz map, today's targets, badges & streaks
   */
  async getJourney(studentId?: string): Promise<StudentJourneyData> {
    const config = studentId ? { params: { studentId } } : undefined;
    const response = await apiClient.get<StudentJourneyData>(
      API_ROUTES.STUDENT_PORTAL.MY_JOURNEY,
      config
    );
    if (!response.data) {
      throw new Error(response.message || 'فشل في استرجاع رحلتك القرآنية');
    }
    return response.data;
  },

  /**
   * Toggle student's self-preparation / review check for today's target
   */
  async toggleSelfPreparation(
    planId: string,
    dayOfWeek: string,
    prepared: boolean
  ): Promise<string> {
    const response = await apiClient.post(API_ROUTES.STUDENT_PORTAL.SELF_CHECK, {
      planId,
      dayOfWeek,
      prepared,
    });
    return response.message || 'تم تحديث حالة التحضير المنزلي بنجاح';
  },
};
