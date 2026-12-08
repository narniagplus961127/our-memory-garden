# Remove shifting page transitions

Status: resolved
Type: task

## Scope

- Roll back the recently added whole-page ViewTransition and its entrance/exit CSS after reported shifting and perceived slowness.
- Keep standard Next navigation, loading skeletons, page markup, music, menu behaviour and block-level effects intact.
- Verify build and live navigation, commit/push and deploy automatically.

## Diagnosis

- The shared public main boundary added in ticket 154 captures the full main content and applies a 4px vertical slide/fade on entry plus exit fading. The installed Next guide confirms route transitions and Suspense reveals activate React ViewTransition boundaries.
- Treat this as a bounded rollback of the new effect in response to the user's report. Removing it eliminates that snapshot/translation path; it does not establish that all loading latency or layout shifts originate there. No frame-rate or PageSpeed improvement is claimed without a performance trace.

## Answer

- PublicPageMain now returns the normal main element directly, with no ViewTransition boundary. Removed the associated snapshot pseudo-element rules and slide/fade keyframes. No remaining ViewTransition references in src.
- Production build including TypeScript, changed-file formatting and diff checks passed. Both existing menu-history checks passed. No data, caching, media, music or access-control changes.

## Delivery

- Implementation `77b2d9a87b701143fe0ebbf81b913708dec1673c` pushed on `codex/remove-page-transition`; [PR 101](https://github.com/narniagplus961127/our-memory-garden/pull/101) merged as `18558bd7f9d793ac719e17d5ba69e556d341b503`.
- Production deployment `dpl_7MaZkmQTGzTjJdd9NVCGhsYnf84C` is READY for that merge SHA with the canonical alias attached and no alias error.
- Live navigation Home → Anniversary completed. After a fresh reload, menu → Our Sweet Memories reached /garden. Main content reported animation none, transform none and opacity 1; the 390px layout review showed normal cards below the header. No console errors captured. Viewport reset and temporary tab closed.
- Browser tooling did not expose document.getAnimations, so this is a navigation/layout smoke check, not a frame-by-frame performance or CLS measurement. No permanent diagnostic instrumentation or deployment gate added.
