# Match the homepage banner to other page images

Status: resolved
Type: task

## Request

Use the same banner/image styling on the homepage as on the other pages.

## Plan

- Remove the homepage-only first-section image override (uncapped 4:3 dimensions).
- Match the saved homepage banner Image settings to the existing full-width cover banners: cover fit, full width, no extra vertical image padding.
- Retain the current photograph and other page content; save the content change through versioned page history.
- Verify the shared 3:2 cover style and 800px height cap on desktop and mobile.

## Implementation and checks

- Removed the homepage-only selector so the shared Image styles control sizing.
- Production homepage `4a274c78-cc0f-4382-b720-7a63a6a81e36` advanced from version 278 to 279. Changed only its first Image's fit, width and zero vertical padding; retained the photograph and all other content and metadata. Transaction assertions confirmed exact preservation outside those properties and that version 278 remains in History.
- Scoped formatting, diff checks and the production build (including TypeScript) passed.

## Delivery

- PR #85 merged as `0fe16d6d4d9b171930cf01d0f20b23721fcabf9c`; deployment `dpl_346A6yZQ1HK93UPmLvPBUM4HLEVF` is READY on the canonical website.
- Live desktop at 1440px: full-width figure, cover fit, shared 3:2 ratio, 800px height cap and zero image padding.
- Live mobile at 390px: full-width image approximately 375 × 250px, cover fit, 3:2 ratio and zero padding. No horizontal overflow or browser errors. Existing photograph and zoom remain available.
