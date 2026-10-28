# Ticket 01: Teacher Ownership Enforcement, PIN Scrubbing, and Report Rate Limiting

## Description
Eliminate C1 (Teacher IDOR on AI Report Generation), H1 (PIN loaded in memory), and H5 (Missing Rate Limiter).

## Acceptance Criteria
1. In `reportRoutes.ts`:
   - Import `reportLimiter` from `middlewares/rateLimiter.js`.
   - Apply `reportLimiter` to `POST /student-monthly`.
   - Restrict `POST /student-monthly` to authorized roles: `ADMIN`, `SUPERVISOR`, `REGISTRAR`, `TEACHER`, `PARENT`, `STUDENT`.
2. In `reportController.ts` (`generateStudentMonthlyReport`):
   - Validate `mongoose.isValidObjectId(studentId)`, return 400 if invalid.
   - Scrub `studentPin` from `.populate('user', 'name email phone')`.
   - Enforce teacher ownership: if `currentUserRole === 'TEACHER'`, verify that `student.currentHalaqah` has `teacher === currentUserId` (or halaqah teacher equals current user). Return 403 Forbidden if not.
3. In `middlewares/rateLimiter.ts`:
   - Add `reportLimiter` allowing 5 requests per 10 minutes per IP.
