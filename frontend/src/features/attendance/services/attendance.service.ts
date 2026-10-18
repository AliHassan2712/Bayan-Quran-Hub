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
   * Fetch attendance roster and KPIs for a specific halaqah on a given date (defaults to today)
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
   * Bulk submit or update attendance for all students in a halaqah on a date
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
   * Get comprehensive attendance history and statistics for a specific student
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
   * Update status or excuse note of a single attendance record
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
   * Fetch daily center-wide attendance overview stats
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
