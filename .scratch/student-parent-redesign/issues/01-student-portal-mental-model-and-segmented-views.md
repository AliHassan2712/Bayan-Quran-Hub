# 01: Student Portal Mental Model & Segmented Views

Type: grilling
Status: resolved
Blocked by: None

## Question
How should the Student Portal (روضة القرآن) reorganize its five major features (Hero Metrics, Today's Mission, 30-Juz Tracker, Teacher Feedback, Badges Grid) to transform from an overwhelming vertical dump into an intuitive, child-friendly learning cockpit?

### Proposed Architecture
Instead of stacking all components on a 4000px vertical scroll, organize into an Intent-Driven Tabbed Layout:
1. **تبويب «وردي اليوم» (The Hero Cockpit)**:
   - Primary Focus: Today's exact mission (السورة والآيات) + زر فتح المصحف + زر أنا جاهز للتسميع + تسجيل التدريب.
   - Quick Achievement Banner: Streak days, memorized count, and latest badge.
2. **تبويب «خريطة الأجزاء (المصحف)»**:
   - The 30 Juz interactive visual map and memorization progress.
3. **تبويب «سجل التسميع وملاحظات الشيخ»**:
   - Teacher feedback, recent recitation sessions, and scores.
4. **تبويب «أوسمتي وإنجازاتي»**:
   - Quranic badges, milestones, and honors.

## Answer
Implemented in `StudentPortalView.tsx`. Replaced the continuous 4000px vertical scroll with 4 segmented tabs: "وردي اليوم والمصحف", "مصحفي وخريطة الأجزاء", "سجل تسميعي والشيخ", and "أوسمتي القرآنية". Each tab isolates visual load, giving young learners immediate focus on their daily mission while keeping deeper journey maps and badges easily accessible.
