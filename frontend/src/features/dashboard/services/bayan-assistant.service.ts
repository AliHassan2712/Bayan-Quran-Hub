import { apiClient } from '@/shared';

export interface AssistantChatResult {
  answer: string;
  suggestedFollowUps: string[];
  generatedByAI: boolean;
  timestamp: string;
}

export const bayanAssistantService = {
  /**
   * طرح سؤال على المساعد الذكي لمنصة بَيَان
   */
  askQuestion: async (question: string): Promise<AssistantChatResult> => {
    const response = await apiClient.post<AssistantChatResult>('/api/ai/assistant', {
      question,
    });
    if (!response.data) {
      throw new Error(response.message || 'تعذر الحصول على إجابة من المساعد الذكي');
    }
    return response.data;
  },
};
