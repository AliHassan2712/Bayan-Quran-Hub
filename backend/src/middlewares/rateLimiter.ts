import rateLimit from 'express-rate-limit';

/**
 * محدد معدل الطلبات لنقاط نهاية تسجيل الدخول الأساسية (تسجيل الدخول بالبريد الإلكتروني ورمز PIN للطالب).
 * يسمح بما يصل إلى 10 محاولات لكل نافذة مدتها 15 دقيقة لكل عنوان IP.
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
 * محدد معدل طلبات صارم لنقاط نهاية إعادة تعيين كلمة المرور الحساسة ورمز OTP.
 * يسمح بما يصل إلى 5 طلبات لكل نافذة مدتها 15 دقيقة لكل عنوان IP.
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
 * محدد معدل الطلبات لنقاط نهاية فحص الإنذار المبكر الثقيلة.
 * يسمح بما يصل إلى 10 عمليات تشغيل فحص لكل نافذة مدتها 10 دقائق لكل عنوان IP.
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
 * محدد معدل الطلبات لنقاط نهاية توليد تقارير الذكاء الاصطناعي الثقيلة.
 * يسمح بما يصل إلى 5 عمليات توليد تقارير لكل نافذة مدتها 10 دقائق لكل عنوان IP.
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
 * محدد معدل الطلبات لاستعلامات مساعد الذكاء الاصطناعي الحواري.
 * يسمح بما يصل إلى 20 استعلامًا لكل نافذة مدتها 10 دقائق لكل عنوان IP.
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
