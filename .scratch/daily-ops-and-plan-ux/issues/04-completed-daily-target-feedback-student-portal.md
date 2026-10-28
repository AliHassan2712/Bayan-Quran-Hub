# 04: Completed Daily Target Feedback in Student Portal

**What to build:** When a teacher records recitation for a plan's target and marks it completed, the student portal and today target card immediately reflect the accomplishment with a celebration state, recitation grade, and verified badge rather than asking the student to prepare again.

**Blocked by:** 02: Fix Live Recitation Modal Pre-selection

**Status:** resolved

- [x] In `backend/src/controllers/studentPortalController.ts`, include `score` and `verifiedAt` in `todayTarget` response payload.
- [x] In `TodayTargetCard.tsx`, check for `target.status === 'COMPLETED'`.
- [x] When completed, display a celebratory banner with score, rating, and teacher verification confirmation.
- [x] Switch pillar action buttons to "مراجعة الورد المنجز 📖".
- [x] Replace the self-preparation action button with a verified completion card.
