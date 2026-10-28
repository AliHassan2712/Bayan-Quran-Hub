# 02: Fix Live Recitation Modal Pre-selection

**What to build:** When an admin or teacher opens the live recitation modal from a student's profile page, the student and their halaqah are immediately pre-selected, the student is populated in the dropdown, the active plan is retrieved, and no blocking validation errors appear.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] In `StudentDetailView.tsx`, extract `currentHalaqah` safely from `student.currentHalaqah || student.halaqah`.
- [x] Pass the preselected student in `studentsList` so the modal dropdown possesses the option and avoids empty-state lockouts.
- [x] In `LiveRecitationModal.tsx`, automatically set `selectedStudentId` and `selectedHalaqahId` when preselected props are provided.
- [x] Prevent resetting `selectedStudentId` on halaqah changes if the student belongs to the selected halaqah or is preselected.
- [x] Verify that opening the modal from a student profile presents no validation warning banners and is immediately ready to log recitation.
