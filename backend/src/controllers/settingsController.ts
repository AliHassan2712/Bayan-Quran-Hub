import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { CenterSettings } from '../models/CenterSettings.js';
import { envConfig } from '../config/env.js';

const updateSettingsSchema = z
  .object({
    centerName: z.string().trim().min(2).max(200).optional(),
    slogan: z.string().trim().max(200).optional(),
    phone: z.string().trim().max(30).optional(),
    email: z.string().trim().email().or(z.literal('')).optional(),
    address: z.string().trim().max(300).optional(),
    academicPolicy: z
      .object({
        minimumPassingScore: z.number().min(50).max(100).optional(),
        maxMemorizationMistakesAllowed: z.number().min(0).max(10).optional(),
        maxTajweedMistakesAllowed: z.number().min(0).max(20).optional(),
        consecutiveFailsAlertThreshold: z.number().min(1).max(5).optional(),
        absenceAlertThreshold: z.number().min(1).max(10).optional(),
      })
      .optional(),
    aiSettings: z
      .object({
        modelName: z.string().trim().max(100).optional(),
        enableAdaptivePlans: z.boolean().optional(),
        enableMonthlyReports: z.boolean().optional(),
      })
      .optional(),
    studentPinSettings: z
      .object({
        pinLength: z.number().min(4).max(8).optional(),
        maxAttempts: z.number().min(1).max(10).optional(),
      })
      .optional(),
  })
  .strict();

/**
 * 1. GET /api/settings
 * Fetch center configurations (Read-only, in-memory fallback without DB mutation)
 */
export const getSettings = async (_req: Request, res: Response): Promise<void> => {
  try {
    const settings =
      (await CenterSettings.findOne()) || {
        centerName: 'مَرْكَزُ بَيَانٍ لِتَعْلِيمِ وَإِتْقَانِ القُرْآنِ الكَرِيمِ',
        slogan: 'وُضُوحُ المُتَابَعَةِ • وَإِتْقَانُ التِّلَاوَةِ',
        phone: '0599000000',
        email: 'info@bayan.com',
        address: 'المملكة العربية السعودية — الرياض',
        academicPolicy: {
          minimumPassingScore: 80,
          maxMemorizationMistakesAllowed: 3,
          maxTajweedMistakesAllowed: 5,
          consecutiveFailsAlertThreshold: 2,
          absenceAlertThreshold: 3,
        },
        aiSettings: {
          modelName: envConfig.geminiModel,
          enableAdaptivePlans: true,
          enableMonthlyReports: true,
        },
        studentPinSettings: {
          pinLength: 4,
          maxAttempts: 5,
        },
      };

    res.json({
      success: true,
      data: settings,
    });
  } catch (error: any) {
    console.error('[Get Settings Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في استرجاع إعدادات المركز',
    });
  }
};

/**
 * 2. PUT /api/settings
 * Update center configurations (Admin only, Zod validated against mass-assignment)
 */
export const updateSettings = async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = updateSettingsSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        message: 'بيانات الإعدادات غير صالحة',
        errors: parseResult.error.errors,
      });
      return;
    }

    const settings = await CenterSettings.findOneAndUpdate(
      {},
      { $set: parseResult.data },
      { new: true, upsert: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'تم حفظ وتحديث إعدادات المركز بنجاح',
      data: settings,
    });
  } catch (error: any) {
    console.error('[Update Settings Error]:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تحديث إعدادات المركز',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * 3. POST /api/settings/test-ai
 * Tests live connection to Google Gemini API
 */
export const testAiConnection = async (req: Request, res: Response): Promise<void> => {
  try {
    const apiKey = envConfig.geminiApiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(400).json({
        success: false,
        message: 'مفتاح GEMINI_API_KEY غير مهيأ في ملف البيئة الخاص بالخادم',
      });
      return;
    }

    let settings: any = null;
    try {
      if (mongoose.connection.readyState === 1) {
        settings = await CenterSettings.findOne();
      }
    } catch {
      // Continue with requested model or fallback
    }

    const requestedModel = req.body?.model || req.query?.model;
    const targetModel =
      (typeof requestedModel === 'string' && requestedModel.trim()) ||
      settings?.aiSettings?.modelName ||
      envConfig.geminiModel ||
      'gemini-3.6-flash';

    const modelsToTry = Array.from(
      new Set([targetModel, 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-flash-latest'])
    );

    let lastErrorStatus = 500;
    let lastErrorMessage = 'تعذر الاتصال بخدمة Google Gemini AI';

    for (const model of modelsToTry) {
      let timeout: NodeJS.Timeout | undefined;
      try {
        const startTime = Date.now();
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

        const controller = new AbortController();
        timeout = setTimeout(() => controller.abort(), 6000);

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: 'أجب بكلمة واحدة فقط: "متصل"',
                  },
                ],
              },
            ],
          }),
        });

        clearTimeout(timeout);
        const latency = Date.now() - startTime;

        if (response.ok) {
          const json: any = await response.json();
          const reply = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || 'متصل';

          res.json({
            success: true,
            message: `الاتصال بمحرك الذكاء الاصطناعي (${model}) نشط ومستقر`,
            data: {
              status: 'CONNECTED',
              model,
              latencyMs: latency,
              reply,
            },
          });
          return;
        }

        lastErrorStatus = response.status;
        lastErrorMessage = `استجاب خادم Gemini برمز خطأ (${response.status}) للنموذج ${model}`;
      } catch (err: any) {
        if (timeout) clearTimeout(timeout);
        lastErrorMessage = err?.message || 'انتهت مهلة الاتصال بخادم Gemini';
      }
    }

    res.status(lastErrorStatus).json({
      success: false,
      message: lastErrorMessage,
    });
  } catch (error: any) {
    console.error('[Test AI Connection Error]:', error);
    res.status(500).json({
      success: false,
      message: 'تعذر الاتصال بخدمة Google Gemini AI',
      error: error.message,
    });
  }
};
