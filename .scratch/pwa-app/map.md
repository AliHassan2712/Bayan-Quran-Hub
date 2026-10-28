# Wayfinder Map: Bayan Quran Hub PWA

## Destination
A production-ready Progressive Web Application (PWA) for Bayan Quran Hub that is installable on mobile devices (iOS & Android) and tablets with a standalone native feel, branded splash and icons, offline resilience, and an intelligent caching strategy for students and teachers.

## Notes
- Platform: Next.js 15 App Router + React 19.
- Target Roles: Students (روضة القرآن), Teachers (حضور وتسميع), Parents (بوابة العائلة).
- Skills: `wayfinder`, `grill-with-docs`, `apple-design`, `poteto-mode`.
- Design Palette: Brand Olive (`#1C4B33`), Warm Gold (`#C28E5C`), Ivory Canvas (`#FAF7F2`).

## Decisions so far
<!-- the index: one line per closed ticket once resolved -->
- [01: PWA Architecture, Offline Scope & Role Prioritization](issues/01-pwa-architecture-and-offline-scope.md): Native Next.js 15 manifest, custom service worker, offline Quran reading cache, deferred web push.
- [02: Web App Manifest, App Icons & Display Mode](issues/02-manifest-branding-and-app-icons.md): Full icon set, Next.js 15 manifest.ts, Apple Web App meta tags.
- [03: Service Worker Tooling & Caching Strategy](issues/03-service-worker-and-caching-strategy.md): Native sw.js, Cache-First static, SWR Quran, offline route, useServiceWorker hook.
- [04: In-App Install Prompt & iOS Home Screen Guidance](issues/04-in-app-install-prompt-and-ios-guidance.md): InstallPromptBanner component, iOS Safari walkthrough modal, 7-day cooldown.

## Not yet specified
- Web Push Notifications infrastructure (VAPID key generation, backend subscription store, daily reminder dispatch).
- Offline background sync queue for teacher recitations when disconnected from mosque Wi-Fi.
- App store wrapper options (TWA / Capacitor) if public app store distribution is later desired.

## Out of scope
- Full native rewrite in Swift or Kotlin.
- Submitting to Apple App Store or Google Play Store in this phase.
- Video/audio call streaming over PWA.
