# 02: Web App Manifest, App Icons & Display Mode

Type: prototype
Status: resolved
Blocked by: 01

## Question
What exact visual metadata, display mode, orientation, and icon assets should represent Bayan Quran Hub when pinned to home screens?

### Key Specifications
- `name`: بَيَانٌ — مجمع الحلقات القرآنية
- `short_name`: بَيَان
- `display`: `standalone`
- `theme_color`: `#1C4B33` (Olive)
- `background_color`: `#FAF7F2` (Ivory)
- `icons`: 192x192, 512x512, maskable icons, Apple touch icon.

## Answer
Generated brand icons under `frontend/public/icons/` with Olive (`#1C4B33`) background and Gold (`#C28E5C`) open book emblem. Implemented Next.js 15 type-safe `manifest.ts` with standalone mode, Arabic RTL metadata, and complete icon array. Configured viewport and Apple web app capabilities in `layout.tsx`.
