# 03: Service Worker Tooling & Caching Strategy

Type: research
Status: resolved
Blocked by: 01

## Question
Which Service Worker implementation best matches Next.js 15 App Router and React 19 without package conflicts?

### Trade-offs
- **Custom Native Service Worker (`public/sw.js`)**:
  - Zero third-party dependencies.
  - 100% compatible with Next.js 15 and React 19.
  - Complete control over static asset caching and offline fallbacks.
- **`@serwist/next`**:
  - Comprehensive Workbox build-time compilation.
  - Adds build dependencies and Webpack integration.

## Answer
Implemented custom native Service Worker at `public/sw.js` with zero third-party dependencies, perfectly compatible with Next.js 15 and React 19. Provides Cache-First for static assets, Stale-While-Revalidate for Quran reading endpoints, Network-First for HTML navigation, and a branded offline fallback route (`/offline`). Created `useServiceWorker` hook with online/offline connectivity listeners.
