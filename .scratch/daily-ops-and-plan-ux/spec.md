# Spec: Daily Operational Usability & Plan-Recitation Synchronization

## Overview
This specification addresses four interconnected UX, data-binding, and status-synchronization issues identified during user acceptance testing (UAT):
1. **Student Enrollment to Halaqah**: Ensuring that selecting a halaqah during student creation reliably binds the student to that halaqah.
2. **Live Recitation Modal Pre-selection**: Ensuring opening the recitation modal from a student profile automatically populates the halaqah and student without form locking or validation failure.
3. **Student Readiness Indication for Teachers**: Surfacing home preparation completion from students to teachers in both the halaqah student roster and the recitation modal.
4. **Completed Daily Target Feedback in Student Portal**: Updating the student portal's today target card to celebrate completed recitation sessions with scores and verified badges rather than showing pending preparation prompts.

## Architecture & Data Flow

### 1. Student Enrollment
- In `frontend/src/features/students/components/EnrollStudentModal.tsx`:
  - Preserve `halaqahId` during gender changes unless the halaqah is strictly incompatible. Support `MIXED` / `ALL` halaqat.
  - Automatically harmonize student `gender` with the selected halaqah's gender when a halaqah is selected from the dropdown.
  - Ensure IDs are normalized (`h.id || h._id`).
- In `backend/src/controllers/studentController.ts`:
  - Ensure gender compatibility checks support `HalaqahGender.MIXED` and `HalaqahGender.ALL`.

### 2. Live Recitation Pre-selection
- In `frontend/src/features/students/views/StudentDetailView.tsx`:
  - Accurately extract `currentHalaqah` from `student`:
    `const halaqah = student.halaqah || (student as any).currentHalaqah;`
    `const halaqahId = halaqah?.id || halaqah?._id?.toString() || halaqah?._id;`
  - Pass `studentsList` containing the preselected student so the modal's dependent dropdown initializes cleanly.
- In `frontend/src/features/recitations/components/LiveRecitationModal.tsx`:
  - When `preselectedStudent` is provided, automatically set `selectedStudentId` and `selectedHalaqahId`.
  - When halaqah changes, do not reset `selectedStudentId` if the preselected student belongs to the selected halaqah or is the preselected student.

### 3. Student Readiness for Teacher
- In `backend/src/controllers/studentController.ts` (`getStudentsByHalaqah`):
  - Query active weekly plans for enrolled students and compute `isPreparedToday` boolean based on today's target notes (`[تم التحضير المنزلي من الطالب بنجاح]`) when not yet completed.
- In `frontend/src/features/halaqat/views/HalaqahDetailView.tsx`:
  - Render a prominent `⚡ جاهز للتسميع` badge on student cards when `isPreparedToday` is true.
- In `frontend/src/features/recitations/components/LiveRecitationModal.tsx`:
  - Display an emerald alert banner when the chosen student has prepared today's target at home.

### 4. Completed Daily Target in Student Portal
- In `backend/src/controllers/studentPortalController.ts`:
  - Include `score`, `verifiedAt`, and status details in `todayTarget`.
- In `frontend/src/features/student-portal/components/TodayTargetCard.tsx`:
  - If `target.status === 'COMPLETED'`, render a celebratory completion card with score, stars, and verified teacher timestamp.
  - Switch pillar action buttons to "مراجعة الورد المنجز 📖".
  - Replace the "أنا جاهز ومستعد للتسميع" button with a verified completion badge.
