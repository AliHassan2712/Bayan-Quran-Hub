# Wayfinder Map: Student and Parent Portals UX Redesign

## Destination
Rebuild and reshape the Student Portal (روضة القرآن) and Parent Portal (بوابة العائلة) to eliminate cognitive overload, visual clutter, and user confusion. Deliver an intentional, calm, Apple-inspired experience tailored specifically for children (gamified daily mission focus) and parents (focused child-switching with clean categorized insights), preserving 100% of existing functionality and business logic.

## Notes
- Roles: Students (روضة القرآن) and Parents (بوابة العائلة والأبناء).
- Core Philosophy: Apple Design Principles + Impeccable Design (Quiet surfaces, hierarchy of intent, breathing room, zero clutter).
- Principles consulted: `principle-redesign-from-first-principles`, `principle-experience-first`, `principle-minimize-reader-load`.
- Domain: Quran memorization, halaqah attendance, teacher pedagogical notes, child motivation badges, daily recitation targets.

## Decisions so far
- [01-student-portal-mental-model-and-segmented-views.md](file:///c:/Users/moham/OneDrive/سطح%20المكتب/Web%20Development/Next-training/Bayan-Quran/Bayan-Quran-Hub/.scratch/student-parent-redesign/issues/01-student-portal-mental-model-and-segmented-views.md): Segregate student portal into 4 intent-driven tabs (today, juz, feedback, badges) with gamified hero stats.
- [02-parent-portal-child-switcher-and-modular-tabs.md](file:///c:/Users/moham/OneDrive/سطح%20المكتب/Web%20Development/Next-training/Bayan-Quran/Bayan-Quran-Hub/.scratch/student-parent-redesign/issues/02-parent-portal-child-switcher-and-modular-tabs.md): Add Apple segmented child pills selector with multi-child filtering in FamilyHubView.
- [03-student-portal-ui-rebuild-and-child-styling.md](file:///c:/Users/moham/OneDrive/سطح%20المكتب/Web%20Development/Next-training/Bayan-Quran/Bayan-Quran-Hub/.scratch/student-parent-redesign/issues/03-student-portal-ui-rebuild-and-child-styling.md): Rebuild StudentPortalView with Apple segmented tabs, child-friendly typography, and focused daily rehearsal flow.
- [04-parent-portal-ui-rebuild-and-quick-actions.md](file:///c:/Users/moham/OneDrive/سطح%20المكتب/Web%20Development/Next-training/Bayan-Quran/Bayan-Quran-Hub/.scratch/student-parent-redesign/issues/04-parent-portal-ui-rebuild-and-quick-actions.md): Rebuild ChildOverviewCard into compact modular view with sub-tabs (plan, recitation, guidance) and quick actions.

## Not yet specified
- Detailed micro-animations for student badge unlocks and daily target completion celebrations.
- Offline audio recording playback cache for rehearsal mode.

## Out of scope
- Modifying backend schemas or API contracts (all endpoints remain identical).
- Changing role permissions or authentication gates.
