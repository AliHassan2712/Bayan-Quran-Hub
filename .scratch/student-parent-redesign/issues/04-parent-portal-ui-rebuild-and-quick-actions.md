# 04: Parent Portal UI Rebuild & Modular Views

Type: prototype
Status: resolved
Blocked by: 02

## Question
How should `ChildOverviewCard` be decomposed into clear, focused sub-views (Overview, Recitations, Guidance, Absence Excuse) to make parental monitoring effortless on mobile screens?

### Decision
1. **Header**: Child avatar, name, current halaqah, memorization percentage badge.
2. **Segmented Sub-tabs**:
   - `plan`: 30 Juz progress meter and active weekly plan status.
   - `recitation`: Star rating (5 stars), score percentage, surah and ayah range, date.
   - `guidance`: Attendance metrics and teacher pedagogical guidance notes.
3. **Action Bar**:
   - Quick PIN display modal.
   - Formal absence excuse submission modal.
   - Switch to student portal shortcut.
4. Preserved 100% of underlying API calls and modal triggers.
