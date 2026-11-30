# 135 — Replace the grid extension with a separate Photo Swiper block

Status: resolved

Restore Photo Grid's original palette label, settings and masonry rendering. Add a first-class PhotoSwiper block in the normal palette, using the existing paginated photo collection/picker/order/description workflow. Match the paper-framed images in the user's existing mixed-content Swiper on His Birthday 2025. Keep the generic Swiper and existing page content unchanged.

## Compatibility

- Preserve existing PhotoGrid collections and their settings. Previously saved optional swiper fields remain accepted for History/import compatibility, but are not exposed or applied by Photo Grid.
- PhotoSwiper has its own persisted type and settings. Share collection storage and access rules. Update the collection-reference SQL function to recognize the new type without changing existing rows or page content.
- Cover public/private media access, copy/import, templates, History and original grid rendering in regression tests.

## Answer

- Restored Photo Grid's original label, fields and renderer. Removed the ad hoc insertion shortcut and its special preset/reconciliation logic.
- Registered PhotoSwiper as an independent block with ordinary drag/add controls, its own defaults and display settings, and the existing modal for batch selection/upload, descriptions and ordering.
- Matched the reference's parchment-and-tape photo framing. The new swiper has no wooden grid-board background. The mixed-content Swiper and existing grid renderer are untouched.
- Shared the versioned photo collection store, pagination and viewer. Extended collection lookup, serialization/import, template placeholders and SQL usage recognition to cover the new block.
- Applied additive migration 0027 to the production collection-reference function after local testing. A transaction verified recognition of Grid and Swiper while ignoring unrelated block types; existing page/media rows were not rewritten.

## Verification

- Production build and TypeScript checks pass; changed-file formatting and both runtime navigation/validation tests pass.
- Extended service regression passes with 1,003 entries: original grid rendering (including deprecated optional layout metadata), standalone swiper rendering, ordering/revisions/copies, metadata privacy, sole-public-swiper photo access, import from another page, placeholders and History restoration/access revocation.
- Browser checked the public reference page, then synthetic local desktop/mobile previews: paper framing, bounded slides, endpoint looping, fullscreen collection navigation, regular palette insertion, Shift selection of three photos, saved desktop count and photos after reopening, and absence of swiper controls on Photo Grid. No horizontal page overflow at 390px.
- Original PhotoGridBlock and mixed-content Swiper renderer have no changes. No production page content was converted or edited.

## Known limitations

- Deprecated PhotoGrid swiper properties stay accepted for saved-content/History compatibility, but Photo Grid always displays masonry again. Add the separate Photo swiper block for sliding collections.
- Looping jumps between endpoints rather than duplicating slides for an endless track. Large collections show seven nearby pagination dots.
