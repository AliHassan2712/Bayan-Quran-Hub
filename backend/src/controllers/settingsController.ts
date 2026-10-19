import { Request, Response } from 'express';
import { CenterSettings } from '../models/CenterSettings.js';

/**
 * 1. GET /api/settings
 * Fetch center configurations
 */
export const getSettings = async (_req: Request, res: Response): Promise<void> => {
  try {
    let settings = await CenterSettings.findOne();
    if (!settings) {
      settings = await CenterSettings.create({});
    }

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
 * Update center configurations (Admin only)
 */
export const updateSettings = async (req: Request, res: Response): Promise<void> => {
  try {
    const updateData = req.body;

    let settings = await CenterSettings.findOneAndUpdate(
      {},
      { $set: updateData },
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
export const testAiConnection = async (_req: Request, res: Response): Promise<void> => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(400).json({
        success: false,
        message: 'مفتاح GEMINI_API_KEY غير مهيأ في ملف البيئة الخاص بالخادم',
      });
      return;
    }

    const startTime = Date.now();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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

    const latency = Date.now() - startTime;

    if (!response.ok) {
      res.status(response.status).json({
        success: false,
        message: `استجاب خادم Gemini برمز خطأ (${response.status})`,
      });
      return;
    }

    const json: any = await response.json();
    const reply = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || 'متصل';

    res.json({
      success: true,
      message: 'الاتصال بمحرك الذكاء الاصطناعي (Gemini 1.5) نشط ومستقر',
      data: {
        status: 'CONNECTED',
        model: 'gemini-3.8-flash',
        latencyMs: latency,
        reply,
      },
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
