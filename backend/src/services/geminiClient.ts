import mongoose from 'mongoose';
import { envConfig } from '../config/env.js';
import { CenterSettings } from '../models/CenterSettings.js';

/**
 * خطأ مخصص يُطلق عند تعذر الوصول إلى خدمة الذكاء الاصطناعي (مثل انقطاع الإنترنت أو غياب المفتاح)
 * لضمان عدم توليد خطط أو تحليلات وهمية دون اتصال فعلي بالذكاء الاصطناعي.
 */
export class AIServiceUnavailableError extends Error {
  public readonly statusCode: number = 503;
  public readonly code: string = 'AI_SERVICE_UNAVAILABLE';

  constructor(
    message: string = 'تعذر الاتصال بخدمة الذكاء الاصطناعي (Google Gemini). يرجى التأكد من توفر اتصال بالإنترنت والمحاولة مرة أخرى.'
  ) {
    super(message);
    this.name = 'AIServiceUnavailableError';
  }
}

interface GeminiCallOptions {
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
  responseMimeType?: 'application/json' | 'text/plain';
}

// قائمة النماذج الفعالة حالياً في واجهة Gemini API مرتبة حسب السرعة والاستقرار
const ACTIVE_GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.6-flash',
  'gemini-3.7-flash',
  'gemini-3.8-flash',
  'gemini-flash-latest',
];

/**
 * استخراج قائمة نماذج Gemini المتاحة مع مراعاة النموذج المحفوظ في إعدادات المركز
 */
async function resolveModelsToTry(): Promise<string[]> {
  let settingsModel: string | undefined;

  try {
    if (mongoose.connection.readyState === 1) {
      const settings = await CenterSettings.findOne().select('aiSettings.modelName').lean();
      settingsModel = settings?.aiSettings?.modelName;
    }
  } catch {
    // تجاهل أخطاء قراءة الإعدادات والاعتماد على الإعداد الافتراضي
  }

  return Array.from(
    new Set(
      [
        settingsModel,
        envConfig.geminiModel,
        ...ACTIVE_GEMINI_MODELS,
      ].filter((m): m is string => Boolean(m && m.trim()))
    )
  );
}

/**
 * استخراج النص النهائي من استجابة Gemini مع استبعاد أجزاء التفكير الداخلي (thought)
 */
function extractCandidateText(json: any): string {
  const parts = json?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';

  const answerText = parts
    .filter((p: any) => !p?.thought && typeof p?.text === 'string')
    .map((p: any) => p.text)
    .join('')
    .trim();

  if (answerText) return answerText;

  // في حال لم توجد علامة thought نعود لأول جزء نصي متاح
  const firstText = parts.find((p: any) => typeof p?.text === 'string')?.text;
  return typeof firstText === 'string' ? firstText.trim() : '';
}

/**
 * استدعاء مباشر لنموذج Google Gemini وإرجاع النص الخام الناتج
 * يرمي خطأ AIServiceUnavailableError عند غياب المفتاح أو انقطاع الإنترنت أو فشل الاستجابة
 */
export async function callGeminiText(
  prompt: string,
  options: GeminiCallOptions = {}
): Promise<string> {
  const apiKey = envConfig.geminiApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new AIServiceUnavailableError(
      'خدمة الذكاء الاصطناعي غير مفعّلة: مفتاح GEMINI_API_KEY غير مهيأ في الخادم.'
    );
  }

  const {
    temperature = 0.25,
    maxOutputTokens = 3000,
    timeoutMs = 15000,
    responseMimeType = 'text/plain',
  } = options;

  const modelsToTry = await resolveModelsToTry();
  let hadNetworkFailure = false;
  let lastErrorDetail = '';

  for (const model of modelsToTry) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature,
            maxOutputTokens,
            ...(responseMimeType === 'application/json'
              ? { responseMimeType: 'application/json' }
              : {}),
          },
        }),
        signal: controller.signal,
      });

      if (res.ok) {
        const json: any = await res.json();
        const rawText = extractCandidateText(json);
        if (rawText.length > 0) {
          return rawText;
        }
        lastErrorDetail = `استجاب النموذج ${model} بمحتوى فارغ`;
        continue;
      }

      lastErrorDetail = `HTTP ${res.status} من النموذج ${model}`;
      if (res.status === 401 || res.status === 403) {
        throw new AIServiceUnavailableError(
          'مفتاح خدمة الذكاء الاصطناعي (Gemini API Key) غير صالح أو منتهي الصلاحية.'
        );
      }
    } catch (err: any) {
      if (err instanceof AIServiceUnavailableError) {
        throw err;
      }
      if (err?.name !== 'AbortError') {
        hadNetworkFailure = true;
      }
      lastErrorDetail = err?.message || 'فشل الاتصال الشبكي';
    } finally {
      clearTimeout(timeoutId);
    }
  }

  if (hadNetworkFailure) {
    throw new AIServiceUnavailableError(
      'لا يمكن الوصول إلى خدمة الذكاء الاصطناعي (Gemini AI) حالياً. يرجى التحقق من اتصال الإنترنت ثم إعادة المحاولة.'
    );
  }

  throw new AIServiceUnavailableError(
    `تعذر توليد الاستجابة من محرك الذكاء الاصطناعي حالياً (${lastErrorDetail || 'خطأ غير متوقع'}). يرجى المحاولة مرة أخرى.`
  );
}

/**
 * استدعاء Google Gemini مع تحليل مخرجات JSON بشكل موثوق وإزالة علامات Markdown
 */
export async function callGeminiJSON<T>(
  prompt: string,
  options: Omit<GeminiCallOptions, 'responseMimeType'> = {}
): Promise<T> {
  const rawText = await callGeminiText(prompt, {
    ...options,
    responseMimeType: 'application/json',
  });

  let cleaned = rawText.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new AIServiceUnavailableError(
      'تعذر قراءة استجابة الذكاء الاصطناعي بصيغة صالحة، يرجى إعادة المحاولة.'
    );
  }
}
