import type { Config } from 'tailwindcss';
import {
  COLOR_TOKENS,
  TYPOGRAPHY_TOKENS,
  ELEVATION_TOKENS,
} from './src/shared/design-system/tokens';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
    './src/shared/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bayan: {
          olive: {
            DEFAULT: COLOR_TOKENS.olive[800],
            ...COLOR_TOKENS.olive,
          },
          gold: {
            DEFAULT: COLOR_TOKENS.gold[500],
            ...COLOR_TOKENS.gold,
          },
          ivory: COLOR_TOKENS.surface.canvas,
          card: COLOR_TOKENS.surface.card,
          surface: COLOR_TOKENS.surface,
          semantic: COLOR_TOKENS.semantic,
        },
      },
      fontFamily: TYPOGRAPHY_TOKENS.fontFamily,
      borderRadius: ELEVATION_TOKENS.borderRadius,
      boxShadow: ELEVATION_TOKENS.boxShadow,
      spacing: {
        '18': '4.5rem',
        '68': '17rem',
      },
    },
  },
  plugins: [],
};

export default config;
