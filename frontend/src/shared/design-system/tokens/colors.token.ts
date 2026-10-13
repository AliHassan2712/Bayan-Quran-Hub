/**
 * Design System - Color Tokens
 * Single Source of Truth for Bayan Quran Hub's color palette.
 * To change the platform theme, update values here.
 */

export const COLOR_TOKENS = {
  // Brand Primary: Deep Olive Green (اللون الأخضر الزيتوني الوقور)
  olive: {
    50: '#F2F7F4',
    100: '#E1ECE5',
    200: '#C3D9CC',
    300: '#9FBFAD',
    400: '#749F87',
    500: '#4D7D64',
    600: '#39634F',
    700: '#2C4E3E',
    800: '#1C4B33', // Primary Base Brand Color
    900: '#143725',
    950: '#0A2015',
  },

  // Brand Secondary & Accents: Sand Gold (لون الذهب الرملي الأصيل)
  gold: {
    50: '#FBF8F3',
    100: '#F5EFE4',
    200: '#EBDDC7',
    300: '#DFC7A4',
    400: '#D4A373',
    500: '#C28E5C', // Secondary Brand Color
    600: '#A87445',
    700: '#875A34',
    800: '#6B4529',
    900: '#543621',
    950: '#331F12',
  },

  // Canvas & Background Surfaces (أرضيات وواجهات التطبيق)
  surface: {
    canvas: '#FAF7F2',     // Ivory Canvas (عاجي مريح للعين)
    card: '#FFFFFF',       // Clean Pure White Card
    muted: '#F8F6F0',      // Soft Muted Background
    subtle: '#F1EFEA',     // Subtle Neutral Border/Hover
  },

  // Neutral Slate for Text and Borders
  neutral: {
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',
    950: '#020617',
  },

  // Semantic Feedback States (الحالات التشغيلية والرسائل)
  semantic: {
    success: {
      light: '#ECFDF5',
      border: '#A7F3D0',
      text: '#065F46',
      icon: '#059669',
    },
    warning: {
      light: '#FFFBEB',
      border: '#FDE68A',
      text: '#92400E',
      icon: '#D97706',
    },
    error: {
      light: '#FEF2F2',
      border: '#FECACA',
      text: '#991B1B',
      icon: '#DC2626',
    },
    info: {
      light: '#EFF6FF',
      border: '#BFDBFE',
      text: '#1E40AF',
      icon: '#2563EB',
    },
  },
} as const;

export type ColorTokens = typeof COLOR_TOKENS;
