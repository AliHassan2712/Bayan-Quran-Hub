# 01: Enforce Authorization, Scoping and Prevent IDORs in Alert Controller

**What to build:**
Enforce strict multi-role authorization checks in `alertController.ts`. Specifically:
1. In `getStudentAlerts`: verify that if caller is `PARENT`, `studentDoc.parent.toString() === currentUserId` (403 if mismatch). If caller is `TEACHER`, verify the student belongs to one of their halaqat (403 if mismatch).
2. In `scanHalaqahAlerts`: check that halaqah exists (404 if not found). If caller is `TEACHER`, verify `halaqah.teacher.toString() === currentUserId` (403 if mismatch).
3. In `scanStudentAlerts`: check that student exists (404 if not found). If caller is `TEACHER`, verify `student.currentHalaqah` belongs to the teacher (403 if mismatch).
4. In `updateAlertStatus`: if caller is `TEACHER`, verify `alert.teacher.toString() === currentUserId` or caller owns `alert.halaqah` (403 if mismatch). Enforce that when setting status to `RESOLVED`, `resolutionNotes` must be non-empty (400 if empty).

**Blocked by:**
None (can start immediately).

**Status:** ready-for-agent

- [ ] Add `PARENT` guardianship check and student existence check in `getStudentAlerts`.
- [ ] Add halaqah existence and `TEACHER` ownership check in `scanHalaqahAlerts`.
- [ ] Add student existence and `TEACHER` halaqah check in `scanStudentAlerts`.
- [ ] Add `TEACHER` ownership check in `updateAlertStatus`.
- [ ] Require non-empty `resolutionNotes` when transitioning to `RESOLVED` in `updateAlertStatus`.
