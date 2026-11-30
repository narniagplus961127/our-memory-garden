# 134 — Add an opt-in Photo Swiper layout

Status: resolved

Extend the existing Photo Grid collection with a swiper layout and Add block shortcut. Share photo selection, drag ordering, captions, storage and fullscreen viewing. Add desktop/mobile slides per view, image shape, arrows, dots, optional autoplay/interval/loop and click-to-zoom. Load only visible/nearby image bytes and fetch more metadata in existing batches.

## Compatibility contract

- Keep the persisted PhotoGrid block type, grid references, existing property names and defaults. Missing photoLayout means the current masonry grid.
- Leave the existing grid renderer and mixed-content Swiper unchanged.
- Switching layouts must not rewrite photos, order, grid settings, revisions or other page content.
- New settings are optional and validated. No production page conversion or database migration.
- Verify legacy grids, editing, pagination, privacy, cloning/templates/history and the new layout before deployment.

## Answer

- The Photos block supports an optional Photo swiper layout and an Add Photo swiper shortcut. Persisted type remains PhotoGrid. Original masonry renderer and mixed-content Swiper are unchanged; no migration or production content edits.
- Added desktop/mobile counts, fit/crop shape, arrows, compact dots, zoom, loop and optional autoplay. Autoplay pauses for interaction, hidden/offscreen content, the viewer and reduced motion. Native horizontal scrolling supports touch and arrow keys.
- Metadata loads only requested batches with a six-batch instance cache; image bytes and mounted slides are limited to the nearby window. The existing picker, ordering, descriptions, access rules and viewer are reused.
- Fixed distant-loop snap points by mounting the destination before scrolling. Shortcut insertion saves the preset atomically, avoiding a race between defaults and autosave.

## Verification

- Extended service regression passed with 1,003 entries: legacy rendering, optional validation, switching layouts without changing order/references/revisions/gap/radius/columns, pagination, public/private access, copies, templates and History.
- Runtime checks passed for legacy settings, invalid settings and bounded navigation/dots through 100,000 items.
- Browser checks with synthetic local photos: desktop three-per-view, 390px and 320px mobile one-per-view, arrows/dots/keyboard, first-to-last looping, fullscreen next/previous and 150% zoom, original grid and mixed Swiper alongside the new layout, shared selection popup, autosave and shortcut persistence after reopening.
- A 101-photo loop requested offset 96 directly rather than loading intermediate batches. Five or fewer photo figures remained mounted at the end; no horizontal page overflow at 320px.
- Existing grid settings retained after editor layout round trips; new swiper settings also retained when returning to swiper.
- Final production build and TypeScript checks passed. Changed files pass formatting. Repository-wide formatting still reports pre-existing warnings in untouched media-filters.tsx and media-filters.spec.ts.

## Known limitations

- Looping jumps between the first and last positions; it does not duplicate photo slides for an endless seamless track. Pagination shows up to seven nearby dots for large collections. Autoplay is deliberately disabled by default and when reduced motion is requested.
- Local browser verification used synthetic photos. No existing production pages are converted to the new layout.
