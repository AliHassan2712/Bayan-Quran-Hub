# Ticket 03: Leaderboard Aggregation and Filter Sanitization

## Description
Eliminate N+1 database queries in `getLeaderboard` (H2), sanitize query parameters (M1), and fix monthly baseline bias (M6).

## Acceptance Criteria
1. In `reportController.ts` (`getLeaderboard`):
   - Sanitize filters:
     - `gender = req.query.gender === 'FEMALE' ? 'FEMALE' : 'MALE'`
     - `period = req.query.period === 'ALL_TIME' ? 'ALL_TIME' : 'MONTHLY'`
     - `limit = Math.min(50, Math.max(1, Math.floor(Number(req.query.limit)) || 10))`
   - Replace the `Promise.all(students.map(...))` loop with two MongoDB `$group` aggregations:
     - `RecitationSession.aggregate`: match `student: { $in: studentIds }, sessionDate: { $gte: periodStartDate }` and group by `student` to calculate `totalRecitations`, `passedRecitations`, `avgScore`.
     - `AttendanceRecord.aggregate`: match `student: { $in: studentIds }, date: { $gte: periodStartDate }` and group by `student` to calculate `totalAttendance`, `presentCount`.
   - Map aggregated metrics in O(1) time per student.
   - For monthly leaderboard, set baseline score to 0 for students with zero recitations instead of 85 (`period === 'MONTHLY' ? 0 : 85`).
