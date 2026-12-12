import { apiClient, API_ROUTES } from '@/shared';
import {
  BulkAttendancePayload,
  HalaqahAttendanceData,
  StudentAttendanceHistoryResponse,
  CenterAttendanceOverviewStats,
  AttendanceStatus,
} from '../types/attendance.types';

export const attendanceService = {
  /**
   * جلب كشف الحضور ومؤشرات الأداء لحلقة محددة في تاريخ معين (الافتراضي اليوم)
   */
  async getHalaqahAttendance(halaqahId: string, date?: string): Promise<HalaqahAttendanceData> {
    const response = await apiClient.get<HalaqahAttendanceData>(
      API_ROUTES.ATTENDANCE.HALAQAH(halaqahId),
      {
        params: {
          date: date || undefined,
        },
      }
    );
    return response.data || (response as any);
  },

  /**
   * إرسال أو تحديث الحضور الجماعي لجميع طلاب الحلقة في تاريخ محدد
   */
  async recordBulkAttendance(payload: BulkAttendancePayload): Promise<{
    success: boolean;
    message: string;
    data: any;
  }> {
    const response = await apiClient.post<{
      success: boolean;
      message: string;
      data: any;
    }>(API_ROUTES.ATTENDANCE.BULK, payload);
    return response.data || (response as any);
  },

  /**
   * جلب سجل الحضور الشامل وإحصائياته لطالب محدد
   */
  async getStudentAttendance(
    studentId: string,
    params?: {
      startDate?: string;
      endDate?: string;
      page?: number;
      limit?: number;
    }
  ): Promise<StudentAttendanceHistoryResponse> {
    const response = await apiClient.get<StudentAttendanceHistoryResponse>(
      API_ROUTES.ATTENDANCE.STUDENT(studentId),
      {
        params: {
          startDate: params?.startDate || undefined,
          endDate: params?.endDate || undefined,
          page: params?.page || 1,
          limit: params?.limit || 20,
        },
      }
    );
    const data = response.data || (response as any);
    return {
      stats: data.stats || {
        totalDays: 0,
        presentDays: 0,
        absentDays: 0,
        lateDays: 0,
        excusedDays: 0,
        attendanceRate: 100,
      },
      records: data.records || [],
      pagination: data.pagination || {
        totalItems: 0,
        currentPage: 1,
        limit: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },

  /**
   * تحديث الحالة أو ملاحظة العذر لسجل حضور واحد
   */
  async updateAttendanceRecord(
    recordId: string,
    payload: { status?: AttendanceStatus; notes?: string }
  ): Promise<any> {
    const response = await apiClient.patch(
      API_ROUTES.ATTENDANCE.UPDATE(recordId),
      payload
    );
    return response.data || (response as any);
  },

  /**
   * جلب إحصائيات النظرة العامة للحضور اليومي على مستوى المركز
   */
  async getCenterAttendanceOverview(date?: string): Promise<CenterAttendanceOverviewStats> {
    const response = await apiClient.get<CenterAttendanceOverviewStats>(
      API_ROUTES.ATTENDANCE.STATS_OVERVIEW,
      {
        params: {
          date: date || undefined,
        },
      }
    );
    return response.data || (response as any);
  },
};
