import { apiClient, API_ROUTES } from '@/shared';
import {
  RecitationSessionItem,
  RecitationSessionsResponse,
  StudentRecitationSummary,
  CreateRecitationPayload,
  UpdateRecitationPayload,
  RecitationFilters,
} from '../types/recitation.types';

export const recitationService = {
  async getRecitations(filters?: RecitationFilters): Promise<RecitationSessionsResponse> {
    const response = await apiClient.get<RecitationSessionsResponse>(
      API_ROUTES.RECITATIONS.LIST,
      {
        params: {
          studentId: filters?.studentId || undefined,
          halaqahId: filters?.halaqahId || undefined,
          teacherId: filters?.teacherId || undefined,
          sessionType:
            filters?.sessionType && filters.sessionType !== 'ALL'
              ? filters.sessionType
              : undefined,
          rating:
            filters?.rating && filters.rating !== 'ALL' ? filters.rating : undefined,
          passed:
            filters?.passed && filters.passed !== 'ALL' ? filters.passed : undefined,
          startDate: filters?.startDate || undefined,
          endDate: filters?.endDate || undefined,
          page: filters?.page,
          limit: filters?.limit,
        },
      }
    );
    const data = response.data || (response as any);
    return {
      sessions: data.sessions || [],
      pagination: data.pagination || {
        totalItems: 0,
        currentPage: 1,
        limit: 15,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },

  async getRecitationById(id: string): Promise<RecitationSessionItem> {
    const response = await apiClient.get<RecitationSessionItem>(
      API_ROUTES.RECITATIONS.DETAIL(id)
    );
    return response.data || (response as any);
  },

  async createRecitation(payload: CreateRecitationPayload): Promise<RecitationSessionItem> {
    const response = await apiClient.post<RecitationSessionItem>(
      API_ROUTES.RECITATIONS.CREATE,
      payload
    );
    return response.data || (response as any);
  },

  async updateRecitation(
    id: string,
    payload: UpdateRecitationPayload
  ): Promise<RecitationSessionItem> {
    const response = await apiClient.put<RecitationSessionItem>(
      API_ROUTES.RECITATIONS.UPDATE(id),
      payload
    );
    return response.data || (response as any);
  },

  async deleteRecitation(id: string): Promise<void> {
    await apiClient.delete(API_ROUTES.RECITATIONS.DELETE(id));
  },

  async getStudentRecitationSummary(
    studentId: string
  ): Promise<StudentRecitationSummary> {
    const response = await apiClient.get<StudentRecitationSummary>(
      API_ROUTES.RECITATIONS.BY_STUDENT_SUMMARY(studentId)
    );
    return response.data || (response as any);
  },

  async getHalaqahTodayRecitations(
    halaqahId: string
  ): Promise<RecitationSessionItem[]> {
    const response = await apiClient.get<RecitationSessionItem[]>(
      API_ROUTES.RECITATIONS.BY_HALAQAH_TODAY(halaqahId)
    );
    return response.data || (response as any) || [];
  },
};
