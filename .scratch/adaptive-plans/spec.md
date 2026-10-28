# Module 4: Adaptive Weekly Plans & AI Plan Advisor Remediation Spec

## Objective
Remediate all Critical (C1, C2), High (H1, H2, H3, H4), and Medium vulnerabilities in Module 4 (Adaptive Weekly Plans, Daily Targets, AI Pedagogical Advisor) across backend controllers, services, models, and routes.

## Vulnerabilities & Root Causes
1. **C1 & C2: Plan Read/Write IDOR & Teacher Isolation Breaches**:
   - `updateDailyTargetStatus`, `updateWeeklyPlan`, and `deleteWeeklyPlan` in `weeklyPlanController.ts` lacked ownership checks. Any teacher could alter, complete, or delete plans from another teacher's halaqah.
   - `getStudentPlansHistory` lacked authorization checks entirely. Any authenticated user (including students/parents) could enumerate any student's plan history.
   - `getStudentActivePlan` only checked `TEACHER` and allowed arbitrary `STUDENT` or `PARENT` callers to read any other student's active plan and teacher contact details.
   - `createWeeklyPlan` checked halaqah ownership but did not check whether the student was actually enrolled in that halaqah.

2. **H1, H2, H3, H4: Adaptive Engine, Concurrency & AI Resilience**:
   - `generateAdaptiveWeeklyTargets` processed `daysToInclude` in input order rather than chronological order (`DAY_OFFSETS`), causing reversed target distributions when days were passed out of order.
   - Out-of-bounds start ayahs could produce invalid ranges.
   - Gemini API calls in `aiPlanAdvisorService.ts` lacked request timeout (`AbortController`), exposing server threads to hanging connections, and sent API key in query string instead of headers.
   - `updateDailyTargetStatus` left `verifiedAt` and `verifiedBy` dangling when targets were unmarked from `COMPLETED`.

## Target Architecture
- **Boundary Discipline**: Every write route enforces role scoping: `ADMIN`/`SUPERVISOR` have center-wide access; `TEACHER` strictly restricted to halaqat they own.
- **Read Scoping**: `STUDENT` only views their own plans; `PARENT` only views their children's plans; `TEACHER` only views students in their halaqat.
- **Resilient AI Calling**: 6-second timeout with `AbortController`, graceful automatic fallback to heuristic engine, and header-based authentication.
- **Temporal Integrity**: `daysToInclude` sorted chronologically prior to target generation.
