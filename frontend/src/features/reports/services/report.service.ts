import { apiClient } from '@/shared';
import { API_ROUTES } from '@/shared/constants/routes.constant';
import {
  StudentMonthlyReportResponse,
  InstitutionalAnalytics,
  ReportStudentOption,
} from '../types/report.types';

const REPORTS_ENDPOINTS = {
  STUDENT_MONTHLY: API_ROUTES?.REPORTS?.STUDENT_MONTHLY || '/api/reports/student-monthly',
  ANALYTICS: API_ROUTES?.REPORTS?.ANALYTICS || '/api/reports/analytics-overview',
  STUDENTS_LIST: API_ROUTES?.REPORTS?.STUDENTS_LIST || '/api/reports/students-list',
};

export const reportService = {
  /**
   * Generates or fetches an AI-powered student monthly performance report
   */
  async generateStudentMonthlyReport(
    studentId: string,
    month?: string
  ): Promise<StudentMonthlyReportResponse> {
    const response = await apiClient.post<StudentMonthlyReportResponse>(
      REPORTS_ENDPOINTS.STUDENT_MONTHLY,
      { studentId, month }
    );

    if (!response.data) {
      throw new Error(response.message || 'فشل في توليد تقرير الأداء للطالب');
    }

    return response.data;
  },

  /**
   * Fetches center-wide institutional analytics and trends
   */
  async getAnalyticsOverview(): Promise<InstitutionalAnalytics> {
    const response = await apiClient.get<InstitutionalAnalytics>(
      REPORTS_ENDPOINTS.ANALYTICS
    );

    if (!response.data) {
      throw new Error(response.message || 'فشل في جلب التحليلات الإحصائية');
    }

    return response.data;
  },

  /**
   * Fetches list of active students for dropdown selector
   */
  async getStudentsForReports(): Promise<ReportStudentOption[]> {
    const response = await apiClient.get<ReportStudentOption[]>(
      REPORTS_ENDPOINTS.STUDENTS_LIST
    );

    return response.data || [];
  },
};
