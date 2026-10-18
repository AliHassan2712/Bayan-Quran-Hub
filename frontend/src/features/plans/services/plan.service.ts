import { apiClient, API_ROUTES } from '@/shared';
import {
  WeeklyPlanItem,
  GenerateAdaptivePlanPayload,
  CreateManualPlanPayload,
  UpdateDailyTargetStatusPayload,
  StudentPlansHistoryResponse,
  PlanStatus,
  AIPlanAdvice,
  DayOfWeek,
  TargetPace,
} from '../types/plan.types';

export const planService = {
  /**
   * Auto-generate an adaptive weekly plan preview or directly save
   */
  async generateAdaptivePlan(
    payload: GenerateAdaptivePlanPayload
  ): Promise<any> {
    const response = await apiClient.post<any>(
      API_ROUTES.PLANS.GENERATE_ADAPTIVE,
      payload
    );
    return response.data !== undefined ? response.data : response;
  },

  /**
   * Consult AI Pedagogical Advisor for student diagnosis and recommended adaptive plan
   */
  async consultAIPlanRecommendation(payload: {
    studentId: string;
    weekStartDate: string;
    daysToInclude?: DayOfWeek[];
    startSurahNumber?: number;
    startAyahNumber?: number;
    saveImmediately?: boolean;
  }): Promise<any> {
    const response = await apiClient.post<any>(
      API_ROUTES.PLANS.AI_RECOMMENDATION,
      payload
    );
    return response.data !== undefined ? response.data : response;
  },

  /**
   * Manually create a weekly plan
   */
  async createManualPlan(payload: CreateManualPlanPayload): Promise<WeeklyPlanItem> {
    const response = await apiClient.post<WeeklyPlanItem>(
      API_ROUTES.PLANS.CREATE,
      payload
    );
    const data = response.data || (response as any);
    return data.plan || data;
  },

  /**
   * Fetch currently active weekly plan for a student
   */
  async getStudentActivePlan(studentId: string): Promise<WeeklyPlanItem | null> {
    try {
      const response = await apiClient.get<WeeklyPlanItem>(
        API_ROUTES.PLANS.STUDENT_ACTIVE(studentId)
      );
      if (response && response.data !== undefined) {
        return response.data;
      }
      return null;
    } catch {
      return null;
    }
  },

  /**
   * Fetch paginated history of plans for a student
   */
  async getStudentPlansHistory(
    studentId: string,
    params?: { page?: number; limit?: number }
  ): Promise<StudentPlansHistoryResponse> {
    const response = await apiClient.get<StudentPlansHistoryResponse>(
      API_ROUTES.PLANS.STUDENT_HISTORY(studentId),
      {
        params: {
          page: params?.page || 1,
          limit: params?.limit || 10,
        },
      }
    );
    const data = response.data || (response as any);
    return {
      plans: data.plans || [],
      pagination: data.pagination || {
        totalItems: 0,
        currentPage: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },

  /**
   * Fetch halaqah student plans for a specific week
   */
  async getHalaqahPlans(
    halaqahId: string,
    params?: { weekDate?: string; status?: PlanStatus }
  ): Promise<WeeklyPlanItem[]> {
    const response = await apiClient.get<WeeklyPlanItem[]>(
      API_ROUTES.PLANS.HALAQAH_PLANS(halaqahId),
      {
        params: {
          weekDate: params?.weekDate || undefined,
          status: params?.status || undefined,
        },
      }
    );
    const data = response.data || (response as any);
    return Array.isArray(data) ? data : data.plans || [];
  },

  /**
   * Update status of a specific day's target (COMPLETED, PARTIAL, MISSED, PENDING)
   */
  async updateDailyTargetStatus(
    planId: string,
    payload: UpdateDailyTargetStatusPayload
  ): Promise<WeeklyPlanItem> {
    const response = await apiClient.patch<WeeklyPlanItem>(
      API_ROUTES.PLANS.UPDATE_DAILY_TARGET(planId),
      payload
    );
    const data = response.data || (response as any);
    return data.data || data;
  },

  /**
   * Update plan title, status, or general notes
   */
  async updatePlan(
    planId: string,
    payload: { title?: string; status?: PlanStatus; notes?: string }
  ): Promise<WeeklyPlanItem> {
    const response = await apiClient.patch<WeeklyPlanItem>(
      API_ROUTES.PLANS.UPDATE(planId),
      payload
    );
    const data = response.data || (response as any);
    return data.data || data;
  },

  /**
   * Delete a plan
   */
  async deletePlan(planId: string): Promise<void> {
    await apiClient.delete(API_ROUTES.PLANS.DELETE(planId));
  },
};
