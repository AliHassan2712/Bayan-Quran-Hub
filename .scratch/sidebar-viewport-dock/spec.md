# Specification: Sidebar Sticky Viewport Dock and Content Refinement

## 1. Problem Statement
The dashboard sidebar suffered from two structural bugs.
First, the sidebar used `w-68` which is an invalid Tailwind CSS class. The width fell back to `width: auto` and varied uncontrollably based on text length.
Second, the sidebar used `lg:static` inside a `flex` container. The default `align-self: stretch` stretched the sidebar across the entire document height. On pages with large tables or lists, the sidebar expanded to 3000px, leaving a massive empty gap and pushing the user card out of sight.

## 2. Target Design
1. **Sticky Viewport Dock (`w-64 h-screen sticky top-0`)**:
   - The desktop sidebar is strictly bound to viewport height.
   - It remains anchored at the right edge while page content scrolls smoothly.
   - It never stretches with page height.
2. **Refined Content Presentation**:
   - Navigation groups receive refined typography and subtle separators.
   - Navigation links receive clear active indicators and tactile press feedback.
   - The user profile card is always visible at the bottom of the viewport.
3. **Responsive Drawer Integration**:
   - Full overlay drawer on mobile viewports.
   - Backdrop blur with one-touch dismiss.
   - Automatic drawer closure upon link selection on mobile.

## 3. Tracer Bullet Tickets
1. `01-sidebar-sticky-viewport-dock.md`: Anchor sidebar to viewport height using sticky positioning and fixed width.
2. `02-sidebar-content-refinement-and-mobile-drawer.md`: Refine internal navigation hierarchy, typography, active states, and mobile touch targets.
3. `03-verification-and-responsive-sweep.md`: Typecheck, lint, and verify responsive behavior across desktop and mobile.
