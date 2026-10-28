# Ticket 01: Parent Portal Child Hijacking Fix and PIN Safety

## Description
Remediate C1 (Child hijacking demo fallback in `getParentChildren`), L1 (Missing ObjectId validation), L2 (Unbounded absence excuse date), and M6 (Token version increment on quick PIN update).

## Acceptance Criteria
1. In `parentController.ts` (`getParentChildren`):
   - Completely remove the demo fallback block (`lines 91-109`). If `students.length === 0`, return `{ success: true, data: [], message: 'لا يوجد أبناء مرتبطون بحسابك بعد، يرجى مراجعة إدارة المركز' }`.
   - Prevent hijacking parent linkage: change line 66 condition to `else if (stDoc && !stDoc.parent)`.
   - Remove demo fallback for admin/supervisor (`lines 112-121`).
   - Remove `studentPin` from user populates across `parentController.ts`.
2. In `updateChildQuickPin`:
   - Validate `Types.ObjectId.isValid(studentId)`, return 400 if invalid.
   - Increment `tokenVersion: 1` on user update so existing student sessions are invalidated.
3. In `submitAbsenceExcuse`:
   - Validate `Types.ObjectId.isValid(studentId)`, return 400 if invalid.
   - Validate date `targetDate`: reject invalid dates (400), reject dates more than 30 days in the past or more than 14 days in the future (400).
