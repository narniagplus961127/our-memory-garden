# Remove animations when opening a page

Status: claimed
Type: task

## Scope

- Make content already in view appear immediately on initial load and page navigation, without a fade/translation.
- Preserve optional offscreen scroll reveals, card hover, menu and photo-viewer interactions; keep saved block settings unchanged.
- Verify visible/offscreen/reduced-motion behavior, build and deploy, then record delivery.

## Answer and verification

- The whole-page transition had already been removed. AnimatedBlock still assigned its fade/translation entry state to content already in view whenever a new route mounted.
- Visible blocks now retain their ordinary, fully visible state. Offscreen blocks still honor their configured scroll reveal; disabled/editor/reduced-motion modes clear stale motion attributes.
- New regression check failed before the fix (`enter` on initial content), then passed for initial and subsequent page mounts, optional scroll reveal, observer cleanup, disabling animation and reduced motion.
- All 14 focused animation, public loading/shell, navigation/music and rendering checks passed. Production build and diff/format checks passed. No saved content, hover, menu, timer or photo-viewer settings changed.
