# Phase 5: Performance Alerts, Early Warning Engine & Remedial Interventions Spec

## Objective
Remediate all Critical (C1, C2, C3), High (H1, H2), and Medium vulnerabilities in Phase 5 across `alertController.ts`, `alertRoutes.ts`, `PerformanceAlert.ts`, `earlyWarningEngine.ts`, and frontend route guards.

## Vulnerabilities & Root Causes
1. **C1, C2, C3: IDOR & Teacher Isolation Breaches**:
   - `getStudentAlerts` allowed `PARENT` in `alertRoutes.ts` but lacked any check for `PARENT` in `alertController.ts`, exposing all student behavioral/academic risk profiles to any authenticated parent.
   - `scanHalaqahAlerts` and `scanStudentAlerts` allowed `TEACHER` without checking if the halaqah/student belongs to the teacher, enabling hostile scan triggering across other teachers' classes.
   - `updateAlertStatus` allowed `TEACHER` without checking alert or halaqah ownership, allowing teachers to resolve or dismiss alerts and inject fake remediation notes for other teachers' classes.
2. **H1, H2: Concurrency & Rate Limiting**:
   - `PerformanceAlert.ts` lacked a partial unique index on active alerts, causing duplicate alert creation during concurrent scans.
   - Scan endpoints lacked rate limiting and halaqah existence checks.
3. **M1, M3, M6, M8: Engine Auto-Resolve, Severity Sorting & Validation**:
   - `RETENTION_STAGNATION` never auto-resolved even after student resumed recitation.
   - Severity sorting in `getAlerts` sorted alphabetically (`CRITICAL, HIGH, LOW, MEDIUM`), causing `LOW` to sort before `MEDIUM`.
   - `updateAlertStatus` allowed resolving without resolution notes.
   - Gemini API called non-existent `gemini-2.5-flash` with key in URL.
   - `/dashboard/alerts` lacked route-level role restriction for `PARENT`/`STUDENT` in `middleware.ts`.
