import rateLimit from 'express-rate-limit';

/**
 * Rate limiter for primary login endpoints (email login & student PIN login).
 * Allows up to 10 attempts per 15 minutes window per IP.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'تم تجاوز الحد الأقصى لمحاولات تسجيل الدخول، يرجى الانتظار لمدة 15 دقيقة قبل المحاولة مجدداً.',
  },
});

/**
 * Strict rate limiter for sensitive password-reset and OTP endpoints.
 * Allows up to 5 requests per 15 minutes window per IP.
 */
export const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'تم تجاوز الحد الأقصى لطلبات رمز التحقق، يرجى الانتظار لمدة 15 دقيقة للحفاظ على أمان حسابك.',
  },
});

/**
 * Rate limiter for heavy early warning scan endpoints.
 * Allows up to 10 scan triggers per 10 minutes window per IP.
 */
export const scanLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'تم تجاوز الحد الأقصى لعمليات الفحص، يرجى الانتظار بضع دقائق قبل إطلاق فحص جديد.',
  },
});

/**
 * Rate limiter for heavy AI report generation endpoints.
 * Allows up to 5 report generations per 10 minutes window per IP.
 */
export const reportLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'تم تجاوز حد توليد التقارير مؤقتاً، يرجى المحاولة بعد قليل.',
  },
});


/**
 * Rate limiter for conversational AI assistant queries.
 * Allows up to 20 queries per 10 minutes window per IP.
 */
export const aiChatLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'تم تجاوز الحد المسموح به من أسئلة المساعد الذكي مؤقتاً، يرجى الانتظار بضع دقائق.',
  },
});
