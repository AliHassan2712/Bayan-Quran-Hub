# 01: Remove Hardcoded Secrets & Enforce Environment Bootstrap

**What to build:** Ensure the application strictly requires `JWT_SECRET` from the environment and fails fast at startup if missing. Completely eliminate all hardcoded fallback secrets across all backend controllers and middlewares so that token forgery is impossible.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Backend refuses to start with an explicit, readable error if `JWT_SECRET` is unset or empty.
- [x] Remove all fallback strings (`bayan_quran_hub_super_secret...` and `bayan_jwt_secret_key`) from `authController.ts`, `authMiddleware.ts`, and `parentController.ts`.
- [x] All token signing and verification operations use the unified environment secret with explicit `{ algorithms: ['HS256'] }`.
- [x] TypeScript compilation succeeds with 0 errors.
