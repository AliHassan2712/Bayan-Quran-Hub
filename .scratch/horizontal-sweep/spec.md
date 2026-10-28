# Phase 8: Final Horizontal Sweep Remediation Spec
(parent / studentPortal / notifications / dashboard / settings)

## Objective
Remediate Critical (C1), High (H1, H2, H3, H4), and Medium (M1-M7, L1-L4) vulnerabilities across the remaining 5 horizontal modules before final client handover.

## Key Vulnerabilities & Solutions
1. **Parent Portal (C1, L1, L2, M6)**:
   - Remove the unsafe demo fallback (`parentController.ts:91-109`) that overwrote student parents. Return empty array `[]` if no children linked.
   - Prevent hijacking parent linkage (`!stDoc.parent`).
   - Scrub `studentPin` from populates.
   - Validate `Types.ObjectId.isValid(studentId)` in `updateChildQuickPin` and `submitAbsenceExcuse`.
   - Increment `tokenVersion` on PIN update to invalidate old student sessions.
   - Constrain absence excuse date to `[-30 days, +14 days]`.

2. **Student Portal (H1, H2, H3)**:
   - Remove all fallback `Student.findOne()` calls in `getStudentJourney` and `toggleSelfPreparation`.
   - Enforce parent ownership (return 404 if child not owned by parent).
   - Enforce teacher halaqah scope (teacher can only view journey of students in their halaqat).
   - Constrain teacher switcher list to students in teacher's halaqat.
   - Enforce role-based student identification in `toggleSelfPreparation` and validate `planId`.

3. **Dashboard & Notifications (H4, M1, M2, M3, M7)**:
   - Add `authorizeRoles` on `GET /api/dashboard/stats` (block Student/Parent from institutional metrics).
   - Scrub phone/email from dashboard halaqat teacher populate.
   - Add `authorizeRoles` on `POST /api/notifications/send`.
   - Scope teacher notification sending to students/parents in teacher's halaqat.
   - Prevent unauthorized users from reading private notifications in `markNotificationAsRead`.
   - Sanitize notification `link` (must start with `/`), cap title (200) and message (2000).

4. **Settings & AI Test (M4, M5, Model Unification)**:
   - Restrict `GET /api/settings` to staff (`ADMIN, SUPERVISOR, REGISTRAR, TEACHER, ACCOUNTANT`).
   - Protect `updateSettings` with Zod schema against mass-assignment.
   - Fix `testAiConnection` to use `envConfig.geminiModel`, `x-goog-api-key` header, and 6s `AbortController`.
