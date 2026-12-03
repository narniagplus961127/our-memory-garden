# Convert template image swipers to Photo Swiper

Status: resolved
Type: task

## Scope

- Inspect all saved templates and convert image-only Swiper blocks to Photo Swiper, retaining their placement, IDs, slide counts and spacing.
- Keep template photo placeholders, preserve unrelated blocks and metadata, and reject a concurrent template edit rather than overwriting it.
- This is a saved-template content update. Existing pages and application code do not need changes or a deployment.

## Inventory

- One saved template: `36e7f634-b18b-406e-b8fe-6473b0c2fdc4`, **Page Template <3**, version 25.
- Two image-only swipers, six empty Image placeholders each. Both show one slide on desktop/mobile with comfortable spacing.
- Original template content and the planned result are saved in ignored local work files for rollback and validation.

## Answer

- Updated the live template from version 25 to 26. Both image-only Swiper blocks are now PhotoSwiper blocks with their original IDs and positions.
- Preserved one photo per view on desktop/mobile, comfortable 16px spacing, 3:2 cover framing, arrows, pagination and click-to-zoom. The two blocks are empty template photo collections, ready for selecting/uploading multiple images. No photo records or existing pages were changed.
- Validated the original and replacement using `validPageData`, confirmed `templatePlaceholders` leaves the result unchanged, and checked that `copyTemplateForPage` produces valid new-page content.
- The production operation locked the row and checked version plus content hash. Reversing only the two replacements reproduced the complete original content, and all metadata except version/update time stayed identical. Read-back matched the validated planned content exactly; no generic Swiper blocks remain in any saved template.
- Auditable operation: [convert-template-image-swipers.sql](../../../scripts/ops/convert-template-image-swipers.sql). Rollback snapshot: `work/template-photo-swiper-before-20261203.json` (ignored local file). No application release is required for the already-saved content change.

## Known limitations

- Templates intentionally keep photo placeholders; choose photos when using the template. The twelve previous Image placeholders become two configurable Photo Swiper collections rather than twelve separate image controls.
