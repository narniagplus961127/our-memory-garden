# Public loading shell and website review

Status: resolved
Type: task

## Scope

- Remove header/footer loading placeholders and keep the real public header/footer outside the content loading boundary.
- Review homepage, Garden filters, category/event navigation, photo viewer and admin lists at desktop/mobile widths. Fix concrete issues found without changing authored content or production data.
- Verify streaming fallback and build, then commit/push/deploy automatically.

## Initial review

- Garden year/search filters, empty results and event navigation worked. Mobile photo viewer next and zoom reached 2 of 6 / 150%. Pages and Media Library loaded with no console errors captured.
- PublicPageSkeleton contains a fake header, and public route boundaries currently encompass the real header/footer. When content suspends, the shared shell is replaced as well. No separate footer bones were found; its disappearance comes from the broad boundary.
- Photo viewer focus return needs a settled-state check before treating the immediate false result as a bug; its modal intentionally restores focus in a later animation frame.

## Answer

- PublicLoadingBoundary now accepts the real header/footer as shell slots outside Suspense. Updated homepage, Garden, categories, event pages and authentication routes. Content alone receives the loading fallback; no header/footer skeleton is rendered.
- PublicPageSkeleton now has a proper main landmark and content-only placeholder. Removed unused brand skeleton CSS. Admin list loading rows no longer show the obsolete separate reorder-button placeholder.
- Homepage data remains request-cached and authorization/not-found checks on event/authentication routes remain before rendering. No privacy, content, storage, billing or production ordering changes.

## Verification

- Added a streaming regression using actual React server rendering with pending content for page, collection and auth variants. It checks a real header/footer outside the loading status, no fake header/footer inside it, a main landmark, and successful content resolution. Initial run failed for missing real shell; all three now pass.
- These checks, both menu-history checks and the music-slot hydration regression all passed (six total). Production build including TypeScript, repository formatting and diff checks passed.
- Live desktop review covered Home, Garden year filtering, debounced search/empty results, event navigation, Pages, Media Library, Navigation and Categories. The category/navigation three-dot menus opened with their expected actions. No production data mutations performed.
- At 390px, photo viewer next advanced to 2 of 6 and zoom reached 150%. A separate settled-state check confirmed closing the viewer returns focus to Open Photo 1, so the earlier immediate false result was the expected deferred focus restoration rather than a bug. No console errors captured during these visits.
- No further blocking defect found in this sampled review. This is not an exhaustive security/load audit or a physical Android/touch test. Loading behaviour is verified by deterministic streaming tests; browser network throttling was not used. Temporary tabs closed and viewport reset.

## Delivery

- Implementation `db10d557c9183f181b4d1e6c17e41a3a329c3a18` pushed on `codex/stable-public-loading`; [PR 102](https://github.com/narniagplus961127/our-memory-garden/pull/102) merged as `47381184ec5cc572ac6d8b55f9e9f3c953862bdd`.
- Production deployment `dpl_B4e6zNST27a31BQoCWVtdrF3yEYW` is READY for that merge SHA, with the canonical alias attached and no alias error.
- Live Garden → menu → Anniversary navigation completed. Header and footer each rendered once, outside loading status. Password recovery page rendered its real header and form heading. No console errors captured; temporary verification tab closed.
