# Ticket 04: E2E Verification Suite for Module 7

## Description
Write and execute an end-to-end integration test suite (`backend/src/scripts/verifyModule7.ts`) verifying all Module 7 functionalities, role authorization, IDOR protections, aggregations, and edge cases.

## Acceptance Criteria
1. Test Teacher IDOR protection: Teacher outside student's halaqah receives 403 Forbidden.
2. Test Teacher authorized access: Teacher inside student's halaqah receives 200 OK.
3. Test Student & Parent access: Own student/parent receives 200 OK; stranger receives 403.
4. Test Invalid `studentId` returns 400 Bad Request.
5. Test `studentPin` is not selected in database populate.
6. Test AI service timeout and fallback to internal heuristic report engine.
7. Test `getLeaderboard` aggregation matches expected composite score calculation and ranks.
8. Test `getLeaderboard` parameter sanitization (clamps negative limit, handles invalid gender).
9. Test `getAnalyticsOverview` role scoping for Teacher vs Admin.
10. Test `getStudentsForReports` scoping for Teacher vs Admin.
11. 100% assertions pass without errors.
