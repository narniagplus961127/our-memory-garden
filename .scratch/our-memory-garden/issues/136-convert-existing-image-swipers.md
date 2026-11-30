# 136 — Convert existing image-only swipers to Photo Swiper

Status: resolved

Check all active production pages and convert image-only Swiper + Image arrangements to the independent PhotoSwiper block. Preserve original photo IDs/order, parent appearance, captions, page details and access settings; retain pre-conversion versions in History. Skip mixed-content swipers.

Inventory: 15 active pages; 12 image-only swipers on 9 public pages, 49 image entries. All use one slide per view, comfortable spacing, inset images and cover cropping; captions are empty and no image links or custom per-image appearance are present.

Add an explicit 3:2 photo shape so conversion preserves the existing Image block's crop. Use a transaction with expected versions, ready-photo checks, reversible block audit, metadata comparisons and History verification.

## Preparation verified

- The session-local SQL converter passed its local transaction test: two nested image-only swipers converted, duplicate photo order and captions preserved, mixed-content swiper unchanged, reverse reconstruction equal to the original document, metadata unchanged and original content archived in History. The test rolled back its fixture.
- Matching 3:2 cover crop is explicit; the 800px image height cap is retained. Runtime validation, changed-file formatting and the production build pass.
- Apply production content changes only after the compatible build is Ready. Keep the pre-conversion page versions and verify all other content/details after conversion.

## Completed

- Compatibility build deployed from PR 81 / merge 8ad64935dcef7c0c5cd26be52d31547777de0c5c before content changes.
- One production transaction converted all 12 image-only swipers across 9 pages into 12 independent PhotoSwiper collections, retaining all 49 entries in their original order. Each page version increased by one and its exact prior row snapshot was verified in History.
- Expected-version and inventory guards passed. Reverse reconstruction verified every unrelated block unchanged. Whole-row comparison verified titles, URLs, dates, categories, covers, visibility and other page details unchanged. Before/after media-usage comparison verified access unchanged.
- Post-conversion inventory: 15 active pages checked, zero old Swiper blocks remaining, 12 PhotoSwiper blocks with 49 entries. No mixed-content swiper was present in the production inventory.
- All nine affected public pages returned HTTP 200 and their expected PhotoSwiper counts. Live birthday-page verification passed for navigation, 3:2 crop, fullscreen next/previous viewing and mobile overflow; no console errors observed.
- Completion notes are retained on the working branch; no further application deployment is needed for this record-only change.
