import { apiClient, API_ROUTES } from '@/shared';
import {
  PerformanceAlertItem,
  AlertStatsOverviewData,
  AlertStatus,
  AlertSeverity,
  AlertType,
} from '../types/alert.types';

export interface GetAlertsParams {
  halaqahId?: string;
  studentId?: string;
  severity?: AlertSeverity | 'ALL';
  type?: AlertType | 'ALL';
  status?: AlertStatus | 'ACTIVE' | 'ALL';
  page?: number;
  limit?: number;
  [key: string]: any;
}

export const alertService = {
  /**
   * جلب قائمة التنبيهات مع عوامل التصفية
   */
  async getAlerts(params?: GetAlertsParams): Promise<{
    alerts: PerformanceAlertItem[];
    pagination: any;
  }> {
    const response = await apiClient.get<any>(API_ROUTES.ALERTS.LIST, { params });
    const data = response.data !== undefined ? response.data : response;
    return {
      alerts: data.alerts || [],
      pagination: data.pagination || { totalItems: 0 },
    };
  },

  /**
   * جلب إحصائيات مؤشرات الأداء الرئيسية (KPI) العامة
   */
  async getAlertsStats(halaqahId?: string): Promise<AlertStatsOverviewData> {
    const response = await apiClient.get<any>(API_ROUTES.ALERTS.STATS, {
      params: halaqahId ? { halaqahId } : undefined,
    });
    const data = response.data !== undefined ? response.data : response;
    return {
      totalActive: data.totalActive || 0,
      criticalCount: data.criticalCount || 0,
      highCount: data.highCount || 0,
      mediumCount: data.mediumCount || 0,
      resolvedCount: data.resolvedCount || 0,
    };
  },

  /**
   * جلب التنبيهات النشطة لطالب محدد
   */
  async getStudentAlerts(studentId: string): Promise<PerformanceAlertItem[]> {
    const response = await apiClient.get<any>(API_ROUTES.ALERTS.BY_STUDENT(studentId));
    const data = response.data !== undefined ? response.data : response;
    return Array.isArray(data) ? data : [];
  },

  /**
   * تشغيل فحص محرك الإنذار المبكر لجميع الطلاب في حلقة معينة
   */
  async scanHalaqah(halaqahId: string): Promise<any> {
    const response = await apiClient.post<any>(API_ROUTES.ALERTS.SCAN_HALAQAH(halaqahId));
    return response.data !== undefined ? response.data : response;
  },

  /**
   * تشغيل الفحص لطالب واحد
   */
  async scanStudent(studentId: string): Promise<any> {
    const response = await apiClient.post<any>(API_ROUTES.ALERTS.SCAN_STUDENT(studentId));
    return response.data !== undefined ? response.data : response;
  },

  /**
   * تحديث حالة التنبيه وتوثيق ملاحظات المعالجة
   */
  async updateAlertStatus(
    alertId: string,
    payload: { status: AlertStatus; resolutionNotes?: string }
  ): Promise<PerformanceAlertItem> {
    const response = await apiClient.patch<any>(
      API_ROUTES.ALERTS.UPDATE_STATUS(alertId),
      payload
    );
    const data = response.data !== undefined ? response.data : response;
    return data;
  },
};
