# 03: Display Student Readiness for Teacher

**What to build:** When a student marks their home preparation ready for today's recitation target, the teacher sees this readiness clearly: both in the halaqah students roster as a "⚡ جاهز للتسميع" badge and in the live recitation modal with a dedicated preparation alert.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] In `backend/src/controllers/studentController.ts` (`getStudentsByHalaqah`), fetch active weekly plans and attach `isPreparedToday: boolean` to each student item.
- [x] In `HalaqahDetailView.tsx`, render a distinctive `⚡ جاهز للتسميع` badge on student cards when `isPreparedToday` is true.
- [x] In `LiveRecitationModal.tsx`, display an emerald alert banner (`✨ الطالب أتم التحضير المنزلي ومستعد للتسميع في الحلقة`) when today's plan target contains the home preparation note.
- [x] In `LiveRecitationModal.tsx` daily target items, display a readiness badge alongside the target day.
