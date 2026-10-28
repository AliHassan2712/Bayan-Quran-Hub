# 06: End-to-End Verification & Regression Testing

**What to build:** Run comprehensive end-to-end regression tests to verify that all critical vulnerabilities (C1–C4) and high risks (H1–H5) are resolved, all existing demo user flows function seamlessly, and both backend and frontend compile with 0 errors.

**Blocked by:** 01-remove-hardcoded-secrets, 02-auth-rate-limiting, 03-crypto-otp-pin-leakage, 04-frontend-open-redirect-middleware, 05-token-versioning-helmet

**Status:** resolved

- [x] Execute automated test suite covering all auth paths with new security validations.
- [x] Verify that missing `JWT_SECRET` stops backend with exit code 1.
- [x] Verify rate limiting triggers HTTP 429 upon repeated failed logins.
- [x] Verify password change immediately invalidates old JWT token.
- [x] Verify open redirect attempts are sanitized back to internal dashboard routes.
- [x] Run full build on backend and typecheck on frontend with 0 errors.
