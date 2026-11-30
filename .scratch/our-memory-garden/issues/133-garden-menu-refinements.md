# 133 — Refine the garden menu controls and full-screen menu

Status: resolved

Apply the six approved menu refinements: a labelled desktop wooden opener and icon-only mobile opener, matching inset wooden close control, simplified seedling/title heading, lighter consistently spaced signs, quieter pots behind the menu, and short panel/sign entrance animations that respect reduced motion. Preserve nested navigation, scrolling, keyboard focus, and menu browser-history behaviour.

## Answer

- Added a visible Menu label to the 104px desktop wooden opener at 1024px and above. Smaller screens retain the 44px icon control. Three equal bars simplify the icon; the accessible name remains Open website menu.
- Restored the same wooden frame to the close control, inset 24px on desktop and 16px on phones, including safe-area protection.
- Removed the repeated brand caption beneath the seedling; retained the accessible Explore the garden heading.
- Slimmed sign frames from 16px to 12px, softened their shadows and used consistent 16px gaps. Nested signs remain smaller and indented.
- Masked the repeated pot pattern near the centre, preserving the decorative edges without reserving extra layout space.
- Added a 220ms panel slide and gentle sign entrances with delays capped at 120ms. New motion is restricted to prefers-reduced-motion: no-preference; existing reduced-motion overrides remain active. No animation libraries, new state, or extra requests.

## Verification

Default production build, TypeScript, Prettier and diff checks passed. Browser checks at 1440px confirmed the labelled 104px opener, matching wooden close at 24px, simplified heading and centre mask. At 390px the opener remains 44px and icon-only, with a 16px close inset. At 320px the full-screen menu had no horizontal overflow. A local 24-item nested menu remained scrollable to its last item while the close control stayed visible. First click opened the parent, Escape collapsed the submenu before closing the menu, and focus returned to the opener. Browser Back closed the menu and Forward reopened it. Temporary local navigation was restored after checking.

The change keeps the existing menu-history hook, current-page markers, link targets and navigation data intact. No production content or database changes.
