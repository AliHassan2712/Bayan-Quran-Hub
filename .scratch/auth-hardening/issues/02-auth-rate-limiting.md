# 02: Production Rate Limiting on Authentication Endpoints

**What to build:** Protect all authentication entry points (`/login`, `/student-pin-login`, `/forgot-password`, `/verify-otp`, `/reset-password`) against automated brute-force attacks and denial-of-service, replacing the spoofable in-memory IP tracking with robust `express-rate-limit`.

**Blocked by:** 01-remove-hardcoded-secrets

**Status:** resolved

- [x] Install and configure `express-rate-limit` with proper proxy trust (`app.set('trust proxy', 1)`).
- [x] Configure rate limiting on `/login` and `/student-pin-login` (e.g. max 10 failed requests per 15 minutes).
- [x] Configure strict rate limiting on `/forgot-password`, `/verify-otp`, and `/reset-password` (e.g. max 5 requests per 15 minutes).
- [x] Remove vulnerable `__pinRateLimits` global map and unvalidated `x-forwarded-for` extraction.
- [x] Return clean Arabic 429 response message when limits are exceeded without leaking internal implementation details.
