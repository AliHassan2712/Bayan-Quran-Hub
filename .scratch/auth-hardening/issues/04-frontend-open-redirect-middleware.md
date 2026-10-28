# 04: Frontend Open Redirect Defense & Next.js Middleware Role Whitelist

**What to build:** Protect users from phishing via unvalidated redirect URLs after login, and fix the accountant route filtering logic in the Next.js middleware so accountants cannot access unauthorized management sections under `/dashboard`.

**Blocked by:** 01-remove-hardcoded-secrets

**Status:** resolved

- [x] In `useLoginForm.ts`, sanitize `callbackUrl` to ensure it is strictly a safe relative path (starts with `/`, does NOT start with `//`, does not contain protocol schemes like `http:` or `https:`).
- [x] Fall back to `APP_ROUTES.DASHBOARD` whenever `callbackUrl` fails validation.
- [x] Fix Next.js middleware accountant prefix logic: allow `/dashboard`, `/dashboard/finance` (and its subpaths), and `/dashboard/leaderboard`, while disallowing `/dashboard/users`, `/dashboard/settings`, and `/dashboard/students`.
- [x] Explicitly check and handle token expiration in Next.js middleware before allowing protected routes.
