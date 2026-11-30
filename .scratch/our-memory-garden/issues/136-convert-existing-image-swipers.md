# 136 — Convert existing image-only swipers to Photo Swiper

Status: claimed

Check all active production pages and convert image-only Swiper + Image arrangements to the independent PhotoSwiper block. Preserve original photo IDs/order, parent appearance, captions, page details and access settings; retain pre-conversion versions in History. Skip mixed-content swipers.

Inventory: 15 active pages; 12 image-only swipers on 9 public pages, 49 image entries. All use one slide per view, comfortable spacing, inset images and cover cropping; captions are empty and no image links or custom per-image appearance are present.

Add an explicit 3:2 photo shape so conversion preserves the existing Image block's crop. Use a transaction with expected versions, ready-photo checks, reversible block audit, metadata comparisons and History verification.

## Preparation verified

- The session-local SQL converter passed its local transaction test: two nested image-only swipers converted, duplicate photo order and captions preserved, mixed-content swiper unchanged, reverse reconstruction equal to the original document, metadata unchanged and original content archived in History. The test rolled back its fixture.
- Matching 3:2 cover crop is explicit; the 800px image height cap is retained. Runtime validation, changed-file formatting and the production build pass.
- Apply production content changes only after the compatible build is Ready. Keep the pre-conversion page versions and verify all other content/details after conversion.
