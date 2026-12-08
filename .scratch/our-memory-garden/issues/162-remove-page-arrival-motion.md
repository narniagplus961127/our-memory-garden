# Remove animations when opening a page

Status: resolved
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

## Delivery

- Implementation `5600bf72cceb3b39f86e23534f9616247551b94a` delivered through [PR 107](https://github.com/narniagplus961127/our-memory-garden/pull/107), merge `7bb510675bac34990b4d39de5ed97b764b65a9fc`.
- Production deployment `dpl_4Cjd9qpxaSBGr4seevb1c5KrZD2r` is READY for that merge, with canonical alias attached and no alias error.
- Live Garden → His Birthday 2025 navigation at 390px: visible animated blocks have no motion state, opacity 1 and transform none, including blocks whose saved animation remains fade-in. One header/footer remains; no captured console errors.
- Viewport reset and temporary browser tab closed. Delivery notes pushed to the working branch without another production build. No new Lighthouse score claimed for this small follow-up.
