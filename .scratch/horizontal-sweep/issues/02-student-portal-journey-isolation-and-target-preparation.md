# Ticket 02: Student Portal Journey Isolation and Target Preparation

## Description
Remediate H1 (Parent seeing stranger journey), H2 (Teacher seeing any student journey), and H3 (Unchecked preparation update).

## Acceptance Criteria
1. In `studentPortalController.ts` (`getStudentJourney`):
   - Import `Halaqah` model.
   - For `PARENT`: If `requestedStudentId` does not match parent's child, or parent has no children, return 404 (`لا يوجد أبناء مرتبطون بحسابك بعد`). Remove fallback `Student.findOne()`.
   - For `TEACHER`:
     - Query teacher's halaqat: `const myHalaqat = await Halaqah.find({ teacher: userId }).select('_id');`
     - If `requestedStudentId` provided, verify student belongs to teacher's halaqat (`currentHalaqah: { $in: myHalaqahIds }`). If not, return 404 (`الطالب غير موجود ضمن حلقاتك`).
     - Remove fallback `Student.findOne()`.
     - In student switcher list: filter `Student.find({ currentHalaqah: { $in: myHalaqahIds } })` instead of center-wide students.
   - For `ADMIN/SUPERVISOR`: Require explicit student or return 404, never fallback to random student.
2. In `toggleSelfPreparation`:
   - Validate `Types.ObjectId.isValid(planId)`, return 400 if invalid.
   - For `STUDENT`: find student strictly by `user: userId`.
   - For `PARENT`: find student by `_id: req.body.studentId, parent: userId`.
   - For `TEACHER`: find student by `_id: req.body.studentId, currentHalaqah: { $in: myHalaqahIds }`.
   - Remove fallback `Student.findOne()`.
