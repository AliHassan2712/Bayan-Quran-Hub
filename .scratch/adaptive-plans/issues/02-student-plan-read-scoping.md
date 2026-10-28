# 02: Close Read IDORs on Student Active Plan and Plan History

**What to build:**
Enforce strict multi-role authorization checks on both `getStudentActivePlan` and `getStudentPlansHistory`. A `STUDENT` caller must only access their own plan records. A `PARENT` caller must only access their linked children's plan records. A `TEACHER` caller must only access students enrolled in their halaqat. Unrelated callers must receive 403 Forbidden.

**Blocked by:**
01: Enforce Teacher Ownership and Enrollment on Plan Management

**Status:** ready-for-agent

- [ ] In `getStudentActivePlan`: enforce role checking for `STUDENT` (`student.user === currentUserId`), `PARENT` (`student.parent === currentUserId`), and `TEACHER` (student must be in teacher's halaqah). Return 403 on mismatch.
- [ ] In `getStudentPlansHistory`: implement identical role authorization checks before querying history. Return 403 on mismatch.
- [ ] Return 404 if student does not exist.
