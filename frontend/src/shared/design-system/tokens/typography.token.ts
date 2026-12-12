/**
 * نظام التصميم - رموز الخطوط والطباعة (Typography Tokens)
 * المصدر الموحد لخطوط المنصة وأحجامها وتدرجاتها.
 */

export const TYPOGRAPHY_TOKENS = {
  // Font Families (الخطوط المعتمدة)
  fontFamily: {
    // خط واجهة المستخدم الأساسي للواجهات العربية الحديثة
    sans: 'var(--font-sans), Tajawal, system-ui, -apple-system, sans-serif',
    // خط نسخ تقليدي أنيق للآيات القرآنية والعناوين
    quran: 'var(--font-quran), Amiri, "Traditional Arabic", serif',
    // خط أحادي العرض للأكواد والرموز والبريد الإلكتروني والأرقام
    mono: 'var(--font-mono), "Fira Code", monospace',
  },

  // أحجام الخطوط مع ارتفاعات الأسطر
  fontSize: {
    '2xs': ['0.6875rem', { lineHeight: '0.875rem' }], // 11px
    xs: ['0.75rem', { lineHeight: '1rem' }],           // 12px
    sm: ['0.875rem', { lineHeight: '1.25rem' }],       // 14px
    base: ['1rem', { lineHeight: '1.5rem' }],          // 16px
    lg: ['1.125rem', { lineHeight: '1.75rem' }],       // 18px
    xl: ['1.25rem', { lineHeight: '1.75rem' }],        // 20px
    '2xl': ['1.5rem', { lineHeight: '2rem' }],         // 24px
    '3xl': ['1.875rem', { lineHeight: '2.25rem' }],    // 30px
    '4xl': ['2.25rem', { lineHeight: '2.5rem' }],      // 36px
  },

  // أوزان الخطوط
  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },
} as const;

export type TypographyTokens = typeof TYPOGRAPHY_TOKENS;
