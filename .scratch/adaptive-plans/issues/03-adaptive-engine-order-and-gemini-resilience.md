# 03: Adaptive Engine Temporal Integrity, Bounds Checking & Gemini API Resilience

**What to build:**
Ensure that generated weekly targets preserve chronological study day progression regardless of how `daysToInclude` is passed in, prevent out-of-bounds start ayahs from breaking calculations, make Gemini API calls resilient with a 6-second timeout and header auth, and enforce partial uniqueness on active plans to avoid race conditions.

**Blocked by:**
01: Enforce Teacher Ownership and Enrollment on Plan Management

**Status:** ready-for-agent

- [ ] In `adaptivePlanService.ts`: sort `activeDays` by `DAY_OFFSETS` chronologically before generating targets.
- [ ] In `adaptivePlanService.ts`: clamp `startAyahNumber` to `[1, surahMeta.totalAyahs]`.
- [ ] In `aiPlanAdvisorService.ts`: add `AbortSignal.timeout(6000)` / `AbortController` to Gemini fetch, switch API key to `x-goog-api-key` header, and verify seamless heuristic fallback on network failures or timeouts.
- [ ] In `WeeklyPlan.ts`: configure partial unique index on `{ student: 1, weekStartDate: 1 }` with `{ partialFilterExpression: { status: 'ACTIVE' } }` or atomic upsert handling.
