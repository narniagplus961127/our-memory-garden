# 131 — Refine the public garden layouts

Status: resolved

Apply all six approved layout refinements: compact mobile filters, grouped event headings/location/date, smaller section/divider gaps, lighter wooden memory-card frames with aligned metadata, subtler repeated pots, and roomier pinned photos. Preserve authored spacing overrides, full-photo homepage banner, pixel font, green header and wooden menu. Check desktop/mobile and deploy.

## Scope

Shared presentation changes apply in the public renderer and editor preview. Update only the verified public event-intro blocks to make the second title line supporting text and reduce saved intro padding; retain text, dates, images, identifiers and page metadata. Saved content changes must be version-checked and recoverable through History.

## Answer

- Search stays full width on mobile, with Year and Category together beneath it; desktop and tablet retain the single row. Clear filters and the no-JavaScript submit remain available.
- Public memory cards use 4px wooden frames, smaller frame/paper padding and softer shadows. Two-line title slots align dates across desktop rows; mobile cards keep natural title height.
- Comfortable/spacious section defaults are smaller. Divider-only sections have compact spacing, including the renderer's slot wrapper. Authored inline spacing keeps precedence.
- Repeated pots use 7% opacity on desktop and 5% on smaller screens, without side gutters reserved for artwork.
- Photo boards have more outer padding. Paper mounts use consistent 14px sides, 24px tops and 22px bottoms; masonry height calculations use the same values.
- Updated the 14 verified public event intros with a version/identifier-checked, row-locked all-or-none write. The original second heading line is now supporting 24px text; saved intro padding is 32px/12px, title/date block padding is 4px/4px. No wording, dates, photo references, page details or identifiers were changed. Previous versions were archived by the enabled History trigger. Private pages were outside this content update.

## Verification

Production build and TypeScript passed. Browser checks at 320, 390, 768 and 1440px: no horizontal overflow; mobile filters occupy two rows and tablet/desktop filters one row. Selecting a year applied automatically and Clear filters restored the full list. Local event fixture uses the new heading/date layout; desktop title slots measured 64.8px consistently. Synthetic portrait/landscape photo tiles had no overlaps and matched the new mount padding. Corrected the divider selector after observing the slot wrapper; measured 8px desktop spacing. React review: no new effects, requests, dependencies, or animation behaviour.

All 14 previous intro versions remain in History. The site keeps the pixel font, forest header, wooden menu, full-photo homepage banner and author-controlled spacing.
