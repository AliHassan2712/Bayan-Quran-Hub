# 01: Fix Student Enrollment Halaqah Binding

**What to build:** When an administrator or registrar adds a new student from the main Students view and selects an active halaqah, the student is successfully assigned to that halaqah on submission without gender mismatch resets or missing halaqah associations.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] In `EnrollStudentModal.tsx`, halaqah selection synchronizes student gender automatically to match the halaqah gender.
- [x] Changing student gender does not wipe halaqah selection if the halaqah is compatible or has `MIXED` / `ALL` gender.
- [x] Backend `studentController.ts` recognizes `HalaqahGender.MIXED` without rejecting valid enrollments.
- [x] Submitting the modal creates the student record and links them to the selected halaqah, incrementing the halaqah's active count.
