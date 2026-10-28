# Phase 7: Reports, Analytics & Honor Roll Leaderboard Remediation Spec

## Objective
Remediate Critical (C1), High (H1, H2, H3, H5), and Medium (M1, M2, M4, M6) vulnerabilities across `reportRoutes.ts`, `reportController.ts`, and `aiReportService.ts`.

## Vulnerabilities & Root Causes
1. **C1 & H1: Teacher Ownership Bypass and PIN Loading in AI Report Generator**:
   - `POST /api/reports/student-monthly` lacks `authorizeRoles` on the route, and `generateStudentMonthlyReport` checks STUDENT and PARENT roles, but has no branch for TEACHER. Any teacher can generate in-depth reports for students outside their halaqat.
   - Line 38 populates `studentPin` needlessly.
2. **H2 & M1, M6: N+1 Database Explosion and Filter Sanitation in Leaderboard**:
   - `getLeaderboard` executes `2N + 1` queries inside `Promise.all(students.map(...))` for all active students.
   - `gender`, `period`, and `limit` query parameters are not sanitized (negative limit, invalid gender/period).
   - In monthly leaderboard, students with zero recitations received an artificial baseline of 85, allowing inactive students to rank higher than active students.
3. **H3, H5 & M4: AI Report Service Hardening & Rate Limiting**:
   - `aiReportService.ts` passes `GEMINI_API_KEY` in URL query params.
   - No `AbortController` timeout on `fetch`.
   - `modelsToTry` starts with deprecated models.
   - Missing rate limiting on `POST /api/reports/student-monthly`.

## Target Architecture & Remediation Plan
- **Ownership & Access Control**: Enforce teacher halaqah membership check, scrub `studentPin`, validate `studentId` with `isValidObjectId`, add `reportLimiter` (5 req / 10 min).
- **Resilient AI Service**: Add 8s `AbortController` timeout, pass key via `x-goog-api-key` header, target `gemini-2.5-flash`, log errors, fallback gracefully to internal heuristic engine.
- **Optimized Leaderboard**: Replace N+1 queries with two MongoDB `$group` aggregations (`recitationAgg` and `attendanceAgg`), sanitize `gender`, `period`, `limit`, and set baseline monthly score to 0 for students with zero recitations.
