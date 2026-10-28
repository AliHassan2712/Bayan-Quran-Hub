# 03: Engine Auto-Resolve, Proper Severity Ordering & Route Guards

**What to build:**
Enhance `earlyWarningEngine.ts` to auto-resolve `RETENTION_STAGNATION` alerts when a student has a recent passing recitation (daysSince < 14 and passed). Decouple recovery auto-resolve for `RECITATION_FAILURE` so a single passing session can trigger resolution. Update Gemini API call to use `gemini-1.5-flash` with key in header `x-goog-api-key`. Map severity weights in `alertController.ts` so `CRITICAL` > `HIGH` > `MEDIUM` > `LOW`. Restrict `/dashboard/alerts` from PARENT and STUDENT roles in Next.js `middleware.ts`.

**Blocked by:**
01: Enforce Authorization, Scoping and Prevent IDORs in Alert Controller

**Status:** ready-for-agent

- [ ] Add auto-resolve logic for `RETENTION_STAGNATION` when a student records a recent recitation with daysSince < 14 and passed.
- [ ] Allow a recent high-scoring passing recitation to auto-resolve `RECITATION_FAILURE` even if total sessions < 2.
- [ ] Use `gemini-1.5-flash` and `x-goog-api-key` header in `earlyWarningEngine.ts`.
- [ ] Correct severity sorting logic in `getAlerts` and `getStudentAlerts` to respect true severity hierarchy instead of alphabetical sort.
- [ ] Add `/dashboard/alerts` to role restrictions for PARENT and STUDENT in `frontend/src/middleware.ts`.
