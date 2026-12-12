import { apiClient, API_ROUTES } from '@/shared';
import { StudentJourneyData } from '../types/student-portal.types';

export const studentPortalService = {
  /**
   * جلب رحلة الطالب الشاملة المناسبة للأطفال، وخريطة الـ 30 جزءًا، وأهداف اليوم، والشارات وسلاسل الإنجاز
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
   * تبديل علامة التحضير الذاتي / المراجعة للطالب لهدف اليوم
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
