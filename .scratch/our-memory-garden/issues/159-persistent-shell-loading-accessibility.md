# Persistent public layout, closer skeletons and keyboard access

Status: resolved
Type: task

## Scope

- Persist the public header/footer between Home, Garden, category and event pages using a shared layout, preserving current-page admin shortcuts and music.
- Match collection/category skeleton spacing and grids to finished listings; use page-specific image/title geometry where available.
- Add a visible-on-focus Skip to content link, focusable main landmarks and clearer keyboard focus without layout-moving outlines.
- Preserve routes, privacy checks, content, admin editing and existing no-header/footer-skeleton behaviour. Verify focused regressions, build and live desktop/mobile navigation; commit/push and auto deploy.

## Answer

- Moved Home, Garden and category/event routes into a URL-neutral (public) group with a shared layout. Header/footer and music host remain mounted during public navigation. Authentication/admin routes keep their existing shells and checks.
- Added page identity scoped to the current pathname, so the persistent header's edit shortcut updates for the new event/homepage and disappears on collections; stale page IDs are never exposed while the next route registers.
- Public layout delegates ordinary same-origin public anchor clicks to Next navigation without eager prefetch. Modified clicks, new tabs, downloads, external/admin/API links and in-page fragments keep native behaviour. Existing menu handling still prevents its own clicks first.
- Garden skeletons use the actual filter/grid layout and six cards; category skeletons omit filters and use one card row. Leading cover-image pages reserve the 3:2 crop, configured maximum height and full/inset width, with the configured title visibility. No photo-byte or extra metadata fetch is needed.
- Added Skip to content before page chrome, focusable main landmarks across public/admin/auth/error screens and visible keyboard outlines. Outline-based focus does not change element geometry; forced-colour focus uses the system highlight.
- Local missing-page review caught duplicate shell output from the inherited root 404. Added a content-only public-group 404 sharing the existing message/action with the root 404.

## Verification

- Ten runtime checks passed: persistent header/footer nodes, correct and non-stale edit targets, delegated internal clicks and native modified/external/download/fragment actions, page-specific cover geometry, four streamed fallback variants, menu history and music-slot hydration.
- Local browser: keyboard Tab exposed Skip to content at top 12px; Enter focused main with a solid outline. At 390px, settled keyboard activation also focused main and content had no horizontal overflow.
- Garden card → event → homepage navigation retained the same Radix menu ID. Edit links changed from the event ID to the homepage ID. Public missing-page view now contains exactly one header/footer. Anonymous local missing and private fixture URLs returned HTTP 404.
- Production build including TypeScript, repository formatting and diff checks passed. Moving route files required clearing stale generated dev route types. A production-mode local preview was correctly rejected by the local-auth guard; testing continued in development with that guard unchanged.
- Shell/data/context boundaries reviewed; no production data, visibility, provider or billing changes. No automatic deployment gate added. Local dev/S3 helpers stopped, PostgreSQL shut down cleanly, viewport reset and temporary tabs closed.

## Limits

- Arbitrary authored layouts and contain-fit images still use an approximate text fallback; only a leading cover image has enough existing settings for a predictable crop reservation. No measured CLS/PageSpeed improvement is claimed.
- Persistent layouts use the established login/logout full navigation or router refresh to refresh header account/navigation data. Access to pages and APIs is still authorized on the server for each request.

## Redirect follow-through

- Initial production review exposed a remaining remount when a card used /p/:id: that redirect route was outside the public group. Moved both /p/:id and /c/:id into the same URL-neutral group, retaining their stable links and original server authorization/not-found checks.
- Local Garden card → /p/:id → event now retains the same Radix menu ID (`radix-_R_3j9eqmlb_`) before and after navigation, with no console errors captured. Production build with the additional route moves passed.

## Delivery

- Main implementation `38c48aba4bba7abb6e075bdb583f6f91970001f9` delivered through [PR 103](https://github.com/narniagplus961127/our-memory-garden/pull/103), merge `478ee2a80d417a8cecc9baab58264ea026f753cb`.
- Stable-ID redirect follow-through `f1ca4ad670e7d39c36128f003a65e560ddbae594` delivered through [PR 104](https://github.com/narniagplus961127/our-memory-garden/pull/104), merge `7b3ca9a590dee3799dd5fccf24983d71ce135a91`.
- Final production deployment `dpl_6LR57vBvhWesHYB3VjcsJLh3aYz1` is READY for that merge SHA, with the canonical alias attached and no alias error.
- Final live Garden → His Birthday 2025 card redirect retained the exact menu instance ID (`radix-_R_ecnldb_`) before/after. The edit link targeted page `941934ff-f072-4254-b2b9-ad24676f714d`.
- At 390px on the live event, Skip to content focused main with a solid outline and no horizontal overflow. Exactly one audio element remained. No console errors captured. Live missing public route rendered one header/footer and the expected not-found message.
- Final viewport reset and temporary tabs closed. Delivery notes pushed on the working branch without a third production build.
