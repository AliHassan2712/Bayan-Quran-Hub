/**
 * Design System - Typography Tokens
 * Single Source of Truth for platform typography, fonts, and scales.
 */

export const TYPOGRAPHY_TOKENS = {
  // Font Families (الخطوط المعتمدة)
  fontFamily: {
    // Primary UI Font for modern Arabic interfaces
    sans: 'var(--font-sans), Tajawal, system-ui, -apple-system, sans-serif',
    // Elegant Traditional Naskh for Quranic Verses and Titles
    quran: 'var(--font-quran), Amiri, "Traditional Arabic", serif',
    // Monospace for codes, tokens, emails, numbers
    mono: 'var(--font-mono), "Fira Code", monospace',
  },

  // Font Sizes with Line Heights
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

  // Font Weights
  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },
} as const;

export type TypographyTokens = typeof TYPOGRAPHY_TOKENS;
