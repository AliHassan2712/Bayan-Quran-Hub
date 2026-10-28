# 01: Enforce Teacher Ownership and Enrollment on Plan Management

**What to build:**
Enforce strict teacher ownership and halaqah enrollment checks on all weekly plan write operations. An outsider teacher must receive 403 Forbidden when attempting to update daily target status (`updateDailyTargetStatus`), update plan details (`updateWeeklyPlan`), or delete a plan (`deleteWeeklyPlan`). In addition, `createWeeklyPlan` must verify that the student is actually enrolled in the targeted halaqah, and `updateDailyTargetStatus` must reset `verifiedAt` and `verifiedBy` when a target is changed away from `COMPLETED`.

**Blocked by:**
None (can start immediately).

**Status:** ready-for-agent

- [ ] In `createWeeklyPlan`: verify that `student.currentHalaqah` equals `payload.halaqahId` (400 if mismatched).
- [ ] In `updateDailyTargetStatus`: if caller is `TEACHER`, verify `plan.teacher.toString() === currentUserId` or caller owns the halaqah (403 if unauthorized).
- [ ] In `updateDailyTargetStatus`: if status is changed away from `COMPLETED`, reset `verifiedAt = null` and `verifiedBy = null`.
- [ ] In `updateWeeklyPlan`: if caller is `TEACHER`, verify ownership (403 if unauthorized).
- [ ] In `deleteWeeklyPlan`: if caller is `TEACHER`, verify ownership (403 if unauthorized).
