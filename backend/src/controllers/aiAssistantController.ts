import { Request, Response } from 'express';
import { z } from 'zod';
import { askBayanAssistant } from '../services/bayanAssistantService.js';
import { AIServiceUnavailableError } from '../services/geminiClient.js';
import { UserRole } from '../types/auth.js';

// مخطط التحقق من نص سؤال المستخدم المرسل للمساعد الذكي
const chatRequestSchema = z.object({
  question: z
    .string({ required_error: 'نص السؤال مطلوب' })
    .trim()
    .min(2, 'يجب أن يكون السؤال حرفين على الأقل')
    .max(500, 'لا يمكن أن يتجاوز السؤال 500 حرف'),
});

/**
 * POST /api/ai/assistant
 * معالجة الاستفسارات التفاعلية الموجهة لمساعد بَيَان الذكي (Gemini AI)
 */
export const chatWithAssistant = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    if (!user || !user.id || !user.role) {
      res.status(401).json({
        success: false,
        message: 'غير مصرح بالدخول، يرجى تسجيل الدخول أولاً',
      });
      return;
    }

    const validation = chatRequestSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: validation.error.errors[0]?.message || 'بيانات السؤال غير صالحة',
      });
      return;
    }

    const { question } = validation.data;
    const userName = user.name || 'المستخدم الكريم';
    const userRole = user.role as UserRole;

    const result = await askBayanAssistant({
      userId: user.id,
      userRole,
      userName,
      question,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    if (error instanceof AIServiceUnavailableError) {
      res.status(error.statusCode).json({
        success: false,
        code: error.code,
        message: error.message,
      });
      return;
    }
    console.error('[خطأ وحدة تحكم المساعد الذكي]:', error);
    res.status(500).json({
      success: false,
      message: 'تعذر معالجة سؤالك في الوقت الحالي، يرجى المحاولة لاحقاً',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
