# 03: Cryptographic OTP & PIN Generation and Log Sanitation

**What to build:** Replace insecure pseudo-random generation with cryptographically secure random integers, completely remove plaintext secret printing from server logs, and unify user existence responses to prevent username/email enumeration.

**Blocked by:** 01-remove-hardcoded-secrets

**Status:** resolved

- [x] Use Node.js `crypto.randomInt` for 6-digit OTP codes, 4-digit student PINs, and random temporary passwords.
- [x] Remove `console.log` statements printing plaintext OTP codes or student PIN credentials.
- [x] Prevent duplicate key crash in `createUser` student PIN generation by handling uniqueness collision gracefully without defaulting to hardcoded '1234'.
- [x] In `forgotPassword`, return a unified success message even if the email does not exist, mitigating account enumeration.
