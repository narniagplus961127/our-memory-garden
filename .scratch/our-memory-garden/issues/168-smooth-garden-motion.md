# Smooth animations and reduce background work

Status: resolved
Type: task

## Request

Make animations smoother and optimise performance while keeping Modern Garden, existing content/settings and immediate page arrivals.

## Scope

- Measure and consolidate scroll-reveal observation on photo-heavy pages.
- Stop live count-up scheduling while the tab is hidden; resume with current time.
- Use short, consistent motion for menu and hover effects without animating layout or adding route transitions.
- Preserve keyboard focus, reduced-motion behavior, photo grid/swiper settings and image loading priorities.

## Validation and delivery

- Baseline regression: the real AnimatedBlock path created 100 observers for 100 offscreen photos (101 cumulatively with an earlier fixture); after consolidation it creates one (2 cumulative). The check failed before the implementation and passes afterward.
- Baseline timer regression: a hidden tab retained an active timeout. After the change, there are zero scheduled ticks while hidden, one on resume and no stacked timers on repeated visibility notifications. Resume uses current time; initial hidden mounting and unmount cleanup are covered.
- All 8 focused runtime checks pass: shared reveals/focus/reduced-motion cleanup, timer visibility, public navigation history, swiper bounds/legacy grid properties, preserved public markup and eager leading-photo/preload behavior.
- Local desktop/mobile browser: menu uses `garden-menu-open` at 220 ms with the new easing; cards/tiles interpolate `translate` only. Scrolling reveals the photos, native swiper advances, viewer opens and zooms to 150%, no horizontal overflow or captured browser errors. Production build/TypeScript and changed-file formatting pass.
- Existing media loading, collection settings, page content, authorization and editor controls are preserved. No animation library, route transition or additional network request is added.

## Delivery

- Merged [PR 112](https://github.com/narniagplus961127/our-memory-garden/pull/112); implementation `bda603f2b6bddc581356fde933fe375696e97b4d`, production merge `46eab73889b679df6e3f05ae3053a9c1d40655b6`.
- Vercel deployment `dpl_5AxpfEh6SMHm7TYsTnDhp6Fgx697` is READY and assigned to `our-memory-garden.vercel.app`.
- Live homepage/menu review confirms `garden-menu-open` at 220 ms, revealed cards after scrolling, translate-only tile transitions, no horizontal overflow and no captured browser errors. The compact footer remains 49.8 px.
- Local preview, photo fixture and database stopped. No Lighthouse/field-score uplift is claimed; measured performance evidence is the observer and hidden-timer regressions above.
