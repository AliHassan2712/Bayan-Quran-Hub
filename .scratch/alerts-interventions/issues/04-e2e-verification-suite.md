# 04: Automated E2E Verification Suite for Phase 5

**What to build:**
Write and execute an automated verification script `backend/src/scripts/verifyModule5.ts` that connects to MongoDB, tests all boundary conditions, IDOR attack scenarios, rate limits, scan permissions, resolution validations, and auto-resolve conditions, asserting 100% pass rate.

**Blocked by:**
01: Enforce Authorization, Scoping and Prevent IDORs in Alert Controller
02: Performance Alert Concurrency Deduplication and Scan Rate Limiting
03: Engine Auto-Resolve, Proper Severity Ordering & Route Guards

**Status:** ready-for-agent

- [ ] Write `backend/src/scripts/verifyModule5.ts` with assertions for:
  - Outsider parent rejected (403) from `getStudentAlerts`.
  - Legitimate parent allowed (200) to view their child's alerts.
  - Outsider teacher rejected (403) from `getStudentAlerts`.
  - Outsider teacher rejected (403) from `scanHalaqahAlerts`.
  - Outsider teacher rejected (403) from `scanStudentAlerts`.
  - Outsider teacher rejected (403) from `updateAlertStatus`.
  - Legitimate teacher allowed (200) to scan their halaqah and update alert status.
  - Reject (400) setting status to `RESOLVED` without non-empty `resolutionNotes`.
  - Unique partial index prevents duplicate active alerts of the same type.
  - Auto-resolve for `RETENTION_STAGNATION` verified upon recent passing recitation.
- [ ] Run script and ensure all tests pass.
