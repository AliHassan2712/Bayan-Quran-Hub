# 04: Automated E2E Verification Suite for Module 4

**What to build:**
Write and execute an automated verification script `backend/src/scripts/verifyModule4.ts` that connects to MongoDB, tests all boundary conditions, IDOR attack scenarios, day ordering, target status verification reset, and role authorization paths, asserting 100% pass rate.

**Blocked by:**
01: Enforce Teacher Ownership and Enrollment on Plan Management
02: Close Read IDORs on Student Active Plan and Plan History
03: Adaptive Engine Temporal Integrity, Bounds Checking & Gemini API Resilience

**Status:** ready-for-agent

- [ ] Write `backend/src/scripts/verifyModule4.ts` with assertions for:
  - Outsider teacher rejected (403) from `updateDailyTargetStatus`, `updateWeeklyPlan`, and `deleteWeeklyPlan`.
  - Student enrollment mismatch rejected (400) in `createWeeklyPlan`.
  - Verification fields reset to null when daily target unmarked from `COMPLETED`.
  - Unrelated student/parent rejected (403) from reading another student's active plan and history.
  - Legitimate student/parent/teacher allowed (200) to read their respective plans.
  - Chronological day ordering verified in generated targets even if passed out of order.
  - Gemini API timeout handled gracefully falling back to heuristic engine.
- [ ] Run script and ensure all tests pass.
