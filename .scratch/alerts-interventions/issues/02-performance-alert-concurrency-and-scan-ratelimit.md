# 02: Performance Alert Concurrency Deduplication and Scan Rate Limiting

**What to build:**
Prevent duplicate active alerts during concurrent scans by introducing a compound partial unique index on `{ student: 1, type: 1 }` for active statuses (`OPEN`, `ACKNOWLEDGED`, `IN_PROGRESS`). Catch MongoDB `11000` duplicate key errors in `earlyWarningEngine.ts` and return the existing active alert instead of throwing an unhandled exception. Add rate limiting to scan endpoints in `alertRoutes.ts`.

**Blocked by:**
01: Enforce Authorization, Scoping and Prevent IDORs in Alert Controller

**Status:** ready-for-agent

- [ ] In `PerformanceAlert.ts`: add `{ unique: true, partialFilterExpression: { status: { $in: ['OPEN', 'ACKNOWLEDGED', 'IN_PROGRESS'] } } }` on `{ student: 1, type: 1 }`.
- [ ] In `earlyWarningEngine.ts`: handle MongoServerError `11000` gracefully during alert creation.
- [ ] In `alertRoutes.ts`: apply rate limiting to `POST /scan/halaqah/:halaqahId` and `POST /scan/student/:studentId`.
