# 05: Token Versioning, Session Revocation & Security Headers

**What to build:** Invalidate active JWT sessions whenever a user resets or changes their password, hide server information, add standard HTTP security headers via `helmet`, and enforce `select: false` on password hashes in the user model.

**Blocked by:** 01-remove-hardcoded-secrets, 03-crypto-otp-pin-leakage

**Status:** resolved

- [x] Add `tokenVersion` (Number, default 0) to `User` schema.
- [x] Increment `tokenVersion` on `changePassword`, `resetPassword`, and `adminResetPassword`.
- [x] Include `tokenVersion` in JWT claims and reject requests in `authMiddleware` if token version does not match database record.
- [x] Add `helmet` to backend and enable in `server.ts`.
- [x] Disable `x-powered-by` header on Express app.
- [x] Add `select: false` to `passwordHash` in `User.ts` model.
