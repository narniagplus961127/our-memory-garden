# Apply Modern Garden consistently

Status: claimed
Type: task

## Request

Replace the pixel theme with the approved Modern Garden direction across the public website, editor and administration: warm cream, sage, forest green, elegant headings, restrained botanical details and clean photo cards.

## Scope

- Replace pixel fonts, wooden signs/boards, fence and pot patterns with one shared theme.
- Keep existing content, authored block settings, media selection, grid/swiper behavior, authorization and upload safeguards.
- Check desktop and mobile layouts, editor preview, menus, photo viewer and reduced motion.
- Commit, push and deploy the approved change.

## Validation and delivery

- Production build and TypeScript pass; changed-file formatting and `git diff --check` pass.
- 11 focused runtime checks pass: public rendering, preserved rich text/image settings, eager leading image/preload, photo grid fetching, legacy grid properties, swiper navigation, editor-frame sizing and account/sign-out safeguards.
- Local browser review: desktop 1366 px and mobile 390/320 px. Dashboard/list cards, full-screen menu, Chinese/English text, editor saved preview, photo grid, swiper navigation and keyboard focus reviewed. At 320 px, no document overflow; counter is three columns/two rows. Grid tile height equals the image height plus the 8 px mount. Photo viewer opens, zooms to 150% and closes, with sage stage and forest chrome.
- All active source imports and theme hooks are free of pixel fonts, wooden signs, repeated pot artwork and footer fence. System font stacks add no font download. New brand SVG regenerates favicon and PNG formats.
- Production content, templates, page visibility and media bytes are not modified. Existing authored colours/fonts, focal points, radii and spacing remain supported.

## Known limitations

- In-app browser editor startup emitted the same previously recorded unattributed MutationObserver diagnostic; the editor reached Saved and rendered the bilingual mobile preview. No theme-specific runtime error was identified. This release does not change editor observation beyond supplying the Modern Garden theme name and shared CSS font variables.
- Historical pixel assets and font tooling remain in the repository for older documentation; the active application does not request them. Exact system-font rendering varies by device.

## Delivery

Local verification complete. Publishing the working branch and production release next.
