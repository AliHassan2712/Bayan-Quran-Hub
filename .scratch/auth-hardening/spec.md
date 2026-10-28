# Spec: Auth & Security Hardening (المحور 1: تحصين المصادقة والأمان)

Status: ready-for-agent

## Problem Statement

During pre-delivery security auditing of Bayan Quran Hub, the authentication, session management, and RBAC subsystem was found to have four critical security vulnerabilities (C1–C4) and several high-risk design flaws (H1–H5):
1. **Hardcoded JWT Fallbacks (C1):** In-source secrets exist across three controllers and middlewares, allowing complete identity and admin token forgery if source code or repository is inspected.
2. **Broken PIN Rate Limiting & DoS Vector (C2):** Spoofable `X-Forwarded-For` header allows unlimited brute-force attempts on 4-digit student PINs, while lack of cleanup and permanent counters causes denial of service across shared mosque/school NATs.
3. **Insecure OTP & Plaintext Log Leakage (C3):** Weak PRNG `Math.random()` used for reset tokens, and OTP codes printed in plaintext to production server logs, combined with user enumeration on password reset endpoints.
4. **Open Redirect Vulnerability (C4):** The frontend login form redirects to unvalidated `callbackUrl` values, enabling credential harvesting and phishing attacks against mosque staff.
5. **Architectural & Middleware Flaws (H1–H5):** 7-day JWT tokens without revocation or token versioning, flawed accountant prefix logic in Next.js middleware, lack of `helmet` security headers, and lack of `select: false` on password hashes.

## Solution

Harden the authentication and RBAC infrastructure across the full stack:
- Enforce strict server startup validation requiring `JWT_SECRET` from environment variables with zero fallback secrets in source code.
- Implement production-grade rate limiting via `express-rate-limit` across all auth endpoints (`/login`, `/student-pin-login`, `/forgot-password`, `/verify-otp`, `/reset-password`).
- Migrate OTP and PIN generation to cryptographically secure `crypto.randomInt`, remove plaintext log leakage, and sanitize endpoint responses to prevent user enumeration.
- Secure frontend login redirect to allow only validated internal relative paths.
- Add `tokenVersion` or password timestamp checks to invalidate old sessions on password reset, integrate `helmet`, and fix Next.js middleware accountant prefix filtering.

## User Stories

1. As a system administrator, I want the backend server to refuse to boot if `JWT_SECRET` is missing from the environment, so that tokens are never signed with an insecure or publicly known fallback key.
2. As a security auditor, I want all references to hardcoded fallback secrets removed from all controllers and middlewares, so that only the configured environment secret can sign or verify tokens.
3. As a Quran student using 4-digit PIN login, I want my PIN authentication to be protected by robust rate limiting that cannot be bypassed by forging request headers, so that malicious actors cannot brute-force my account.
4. As a center administrator, I want multiple students sharing the same school or mosque Wi-Fi/NAT not to be permanently locked out if one child enters an incorrect PIN, so that normal center operations are not disrupted.
5. As a staff member requesting a password reset, I want my 6-digit OTP code to be generated using cryptographically secure randomness and delivered without being logged in plaintext to server logs, so that log access does not compromise user accounts.
6. As a center teacher, I want the login screen to never redirect me to external third-party domains after authentication, so that I am protected from phishing campaigns using malicious callback URLs.
7. As a mosque accountant, I want the Next.js middleware to strictly restrict my access to `/dashboard` and `/dashboard/finance` only, preventing navigation into `/dashboard/users`, `/dashboard/settings`, or general student management.
8. As a user who changes their password after an account compromise, I want all previously issued active JWT sessions to be immediately invalidated, so that an attacker holding an old token cannot continue accessing the platform.
9. As a platform user, I want HTTP security headers (CSP, HSTS, X-Content-Type-Options) to be automatically applied to all API responses via `helmet`, with `X-Powered-By` hidden, so that server fingerprinting is mitigated.
10. As a user querying public or staff APIs, I want password hashes to be excluded by default at the schema level (`select: false`), so that no future queries accidentally expose credentials.

## Implementation Decisions

- **Strict Environment Validation:** Create a centralized configuration loader that throws an immediate startup error if `JWT_SECRET` is missing. Remove all `|| 'bayan_...'` fallback strings from `authController.ts`, `authMiddleware.ts`, and `parentController.ts`.
- **Rate Limiting Engine:** Add `express-rate-limit` to `backend/package.json`. Define distinct rate limiters:
  - Auth Limiter for `/login` and `/student-pin-login` (e.g. 10 attempts per 15 minutes per IP + identifier key).
  - OTP Limiter for `/forgot-password`, `/verify-otp`, `/reset-password` (e.g. 5 requests per 15 minutes).
  - General API Limiter (e.g. 100 requests per minute).
  - Configure Express with `app.set('trust proxy', 1)` correctly.
- **Cryptographic Randomness & Zero Log Leakage:**
  - Replace `Math.random()` in OTP generation, student PIN generation, and temp password generation with `crypto.randomInt()`.
  - Delete `console.log` statements printing plaintext OTP codes.
- **Open Redirect Sanitization:**
  - In `useLoginForm.ts`, validate `callbackUrl`: ensure it begins with `/`, does NOT begin with `//`, and does NOT contain protocol schemes (`http:`, `https:`, `javascript:`). Fallback to `APP_ROUTES.DASHBOARD`.
- **Session Revocation & Token Versioning:**
  - Add `tokenVersion: { type: Number, default: 0 }` to `User` schema.
  - Increment `tokenVersion` on password change, password reset, or admin reset.
  - Include `tokenVersion` in the JWT payload and verify that `decoded.tokenVersion === user.tokenVersion` in `authMiddleware.ts`.
- **Next.js Middleware Whitelist Fix:**
  - Fix accountant prefix logic: allow exact `/dashboard`, exact `/dashboard/finance`, and subpaths of `/dashboard/finance/*`, but explicitly reject any other `/dashboard/*` path.
- **Security Headers & Schema Defaults:**
  - Add `helmet` package to backend dependencies. Enable `app.use(helmet())` and `app.disable('x-powered-by')` in `server.ts`.
  - Set `select: false` on `passwordHash` in `User.ts`.

## Testing Decisions

- Test only through external boundaries:
  - HTTP requests to Express endpoints checking response status codes, header flags (`Set-Cookie`, `X-Content-Type-Options`), and JSON payloads.
  - Simulate brute-force attack requests against `/student-pin-login` and `/login` to verify HTTP 429 responses.
  - Simulate malicious redirect URLs (`https://evil.com`, `//evil.com`) against the login form to verify safe redirection to `/dashboard`.
  - Verify that old JWT tokens return 401 after `changePassword` or `resetPassword` has executed.

## Out of Scope

- Implementing third-party OAuth providers (Google, Microsoft) — the client specification requires internal credentials only.
- Complex multi-factor hardware security keys (WebAuthn/FIDO2).
- Migration of subsequent modules (Halaqat, Recitations, Finance) — reserved for Modules 2–8.

## Further Notes

- All changes maintain full backward compatibility with the existing seeded demo accounts (`admin@bayan.com`, `teacher@bayan.com`, PIN `1234`, etc.).
