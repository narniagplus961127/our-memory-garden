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
