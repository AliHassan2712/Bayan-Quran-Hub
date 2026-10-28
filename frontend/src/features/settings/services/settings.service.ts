import { apiClient } from '@/shared';
import { API_ROUTES } from '@/shared/constants/routes.constant';
import { ICenterSettings, AiTestResult } from '../types/settings.types';

const SETTINGS_ENDPOINTS = {
  GET: API_ROUTES?.SETTINGS?.GET || '/api/settings',
  UPDATE: API_ROUTES?.SETTINGS?.UPDATE || '/api/settings',
  TEST_AI: API_ROUTES?.SETTINGS?.TEST_AI || '/api/settings/test-ai',
};

export const settingsService = {
  async getSettings(): Promise<ICenterSettings> {
    const response = await apiClient.get<ICenterSettings>(SETTINGS_ENDPOINTS.GET);
    if (!response.data) {
      throw new Error(response.message || 'فشل في جلب إعدادات المركز');
    }
    return response.data;
  },

  async updateSettings(payload: Partial<ICenterSettings>): Promise<{ settings: ICenterSettings; message: string }> {
    const response = await apiClient.put<ICenterSettings>(SETTINGS_ENDPOINTS.UPDATE, payload);
    if (!response.data) {
      throw new Error(response.message || 'فشل في حفظ إعدادات المركز');
    }
    return {
      settings: response.data,
      message: response.message || 'تم حفظ الإعدادات بنجاح',
    };
  },

  async testAiConnection(model?: string): Promise<AiTestResult> {
    const response = await apiClient.post<AiTestResult>(SETTINGS_ENDPOINTS.TEST_AI, { model });
    if (!response.data) {
      throw new Error(response.message || 'فشل في فحص اتصال الذكاء الاصطناعي');
    }
    return response.data;
  },
};
