# Ticket 03: Dashboard and Notifications Access Control

## Description
Remediate H4 (Dashboard stats open to Student/Parent), M1 (Notification send route unguarded), M2 (Teacher messaging arbitrary students/parents), M3 (Private notification read contamination), and M7 (Unvalidated notification links and lengths).

## Acceptance Criteria
1. In `dashboardRoutes.ts`:
   - Add `authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.REGISTRAR, UserRole.TEACHER, UserRole.ACCOUNTANT)` on `GET /stats`.
2. In `dashboardController.ts`:
   - Scrub `email phone` from `topHalaqat` teacher populate, keeping only `name`.
3. In `notificationRoutes.ts`:
   - Add `authorizeRoles(UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.TEACHER, UserRole.ACCOUNTANT, UserRole.REGISTRAR)` on `POST /send`.
4. In `notificationController.ts`:
   - In `sendCustomNotification`:
     - Cap `title` at 200 characters and `message` at 2000 characters.
     - Validate `link`: must be a safe internal relative path starting with `/` (reject `javascript:` or external protocols).
     - If sender is `TEACHER`:
       - If `targetType === 'STUDENT'`: verify student is enrolled in one of the teacher's halaqat.
       - If `targetType === 'PARENT'`: verify parent has a child in one of the teacher's halaqat.
   - In `markNotificationAsRead`:
     - If `notification.recipient && notification.recipient.toString() !== userId`: check if `targetRole && (targetRole === userRole || userRole === UserRole.ADMIN)`. If not, return 403 Forbidden.
