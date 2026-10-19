import { apiClient, API_ROUTES } from '@/shared';
import {
  EnrichedChild,
  SwitchTokenResponse,
  AbsenceExcusePayload,
} from '../types/parent.types';

export const parentService = {
  /**
   * Fetch all children associated with the authenticated parent
   */
  async getChildren(): Promise<EnrichedChild[]> {
    const response = await apiClient.get<EnrichedChild[]>(
      API_ROUTES.PARENT.CHILDREN
    );
    return response.data || [];
  },

  /**
   * Generate one-click switch token and seamlessly enter child view
   */
  async generateSwitchToken(studentId: string): Promise<SwitchTokenResponse> {
    const response = await apiClient.post<SwitchTokenResponse>(
      API_ROUTES.PARENT.SWITCH_TOKEN(studentId)
    );
    if (!response.data) {
      throw new Error(response.message || 'فشل توليد رمز الدخول لحساب الابن');
    }
    return response.data;
  },

  /**
   * Reset child 4-digit PIN directly
   */
  async updateQuickPin(studentId: string, newPin: string): Promise<string> {
    const response = await apiClient.patch(
      API_ROUTES.PARENT.QUICK_PIN(studentId),
      { newPin }
    );
    return response.message || 'تم تحديث رمز الدخول بنجاح';
  },

  /**
   * Submit an advance excuse for student absence
   */
  async submitAbsenceExcuse(
    studentId: string,
    payload: AbsenceExcusePayload
  ): Promise<string> {
    const response = await apiClient.post(
      API_ROUTES.PARENT.EXCUSE_ABSENCE(studentId),
      payload
    );
    return response.message || 'تم توثيق عذر الغياب بنجاح';
  },
};
