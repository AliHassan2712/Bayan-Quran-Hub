# 02: Parent Portal Child Switcher & Modular Tabs

Type: grilling
Status: resolved
Blocked by: None

## Question
How should the Parent Portal (بوابة العائلة) present multi-child information without producing infinite-scrolling monolithic cards?

### Decision
1. **شريط اختيار الابن (Apple Segmented Child Bar)**:
   - Added `selectedChildId` state (`'all' | childId`).
   - Pill selector bar with child avatar, name, and memorized ajza badge.
   - Allows switching between a single child's view or all children.
2. **بطاقة ملخص سريعة (Executive Snapshot)**:
   - High-level glance in hero banner: total children, total ajza, and overall attendance rate.
3. **أقسام منظمة ومركزة للابن المختار**:
   - Decomposed `ChildOverviewCard` into 3 clean segmented sub-views (`plan`, `recitation`, `guidance`).
   - Quick action bar for PIN code, absence excuse modal, and direct student portal switch.
