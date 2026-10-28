# 01: Sidebar Sticky Viewport Dock and Container Boundaries

**What to build:** Anchor the desktop sidebar to the viewport height using sticky positioning and standard width classes. Replace `w-68` with `w-64`. Replace `lg:static` with `lg:sticky lg:top-0 lg:h-screen lg:shrink-0`. Ensure the sidebar never expands with page scroll height.

**Blocked by:** None (can start immediately)

**Status:** completed

- [x] Update `DashboardSidebar.tsx` root container to use `w-68` with verified Tailwind spacing tokens.
- [x] Configure desktop docking with `lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:self-start lg:translate-x-0`.
- [x] Ensure internal layout splits header, navigation, and user footer cleanly without infinite height stretching.
- [x] Verify that scrolling tall pages keeps the sidebar anchored and visible.
