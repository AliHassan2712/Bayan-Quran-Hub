/**
 * نظام التصميم - رموز التباعد وانحناءات الحواف والارتفاعات
 * يحدد التسلسل الهرمي للارتفاعات وانحناءات الحدود واللمسات البصرية.
 */

export const ELEVATION_TOKENS = {
  // Border Radii (الانحناءات)
  borderRadius: {
    none: '0px',
    xs: '0.25rem',   // 4px
    sm: '0.375rem',  // 6px
    md: '0.5rem',    // 8px
    lg: '0.75rem',   // 12px
    xl: '1rem',      // 16px
    '2xl': '1.25rem',// 20px
    '3xl': '1.5rem', // 24px
    full: '9999px',
  },

  // Box Shadows (الظلال والعمق البصري)
  boxShadow: {
    none: 'none',
    subtle: '0 1px 2px 0 rgba(0, 0, 0, 0.04)',
    card: '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px -1px rgba(0, 0, 0, 0.05)',
    dropdown: '0 4px 6px -1px rgba(0, 0, 0, 0.07), 0 2px 4px -2px rgba(0, 0, 0, 0.05)',
    modal: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
    goldGlow: '0 0 15px -3px rgba(194, 142, 92, 0.25)',
  },
} as const;

export type ElevationTokens = typeof ELEVATION_TOKENS;
