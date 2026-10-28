# Ticket 05: E2E Verification Suite and Documentation for Module 8

## Description
Write and execute an end-to-end integration test suite (`backend/src/scripts/verifyModule8.ts`) covering all 5 domains of Module 8, and update `docs/AUDIT_REMEDIATION_LOG.md` with full details.

## Acceptance Criteria
1. Write `backend/src/scripts/verifyModule8.ts`:
   - Test Parent Portal: empty children array returned without hijacking students, PIN change invalidates tokenVersion, absence excuse date bounds.
   - Test Student Portal: parent cannot view stranger journey, teacher cannot view journey of student outside halaqat, toggleSelfPreparation enforces ownership.
   - Test Dashboard: Student/Parent blocked with 403 on `/api/dashboard/stats`, staff allowed, teacher contact details scrubbed.
   - Test Notifications: Teacher blocked from sending notification to stranger student/parent, unauthorized read blocked with 403.
   - Test Settings: Student/Parent blocked with 403 on `GET /api/settings`, updateSettings protected with Zod, testAiConnection uses header and timeout.
2. 100% assertions pass without errors.
3. Update `docs/AUDIT_REMEDIATION_LOG.md` with complete Module 8 remediation summary.
