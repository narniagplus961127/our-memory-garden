# Two-row desktop timer and website review

Status: resolved
Type: task

## Scope

- Display the six-value Live Count Up as two rows of three on desktop as well as mobile, retaining its shared wooden frame and saved settings.
- Use the shared pixel font throughout the theme, including body copy, dates, captions and timer labels (user follow-up). Preserve explicitly authored font settings.
- Review the public homepage, Garden/cards, menu and photo viewer; apply concrete visual/usability fixes supported by that review.
- Verify responsive layouts and deploy automatically. Preserve authored content and privacy; no new deployment gates, services or billing changes.

## Answer

- The six-value calendar counter uses three columns at all viewport sizes, producing a date row and a clock row. Its desktop frame is limited to 660px, with a subtle separator between rows. Total-day and clock-hidden variants retain their existing layouts and saved settings.
- Public reading text, dates, captions and timer labels now use the shared pixel font again. Removed the unused system-font variable. Dates and small timer captions/labels use 14px for readability. Explicitly selected fonts inside authored rich text retain priority.
- Fixed the photo carousel's near-invisible pale focus outline and applied the same visible outline to the general Swiper. It follows current text colour, allowing dark text on light sections and light text on dark sections.

## Verification

- Local desktop DOM geometry: 660px timer with three equal columns; the first three values share one top coordinate, the remaining three share the next.
- At 320px, document and scroll widths both measured 305px; unit positions were exactly two rows of three. Pixel font families were checked on body copy, timer labels and captions.
- Keyboard ArrowRight focused and advanced Photo Swiper. Its :focus-visible outline was the current dark garden text colour, replacing parchment on a pale background.
- Production build (including TypeScript), formatting and diff checks passed. No new dependency or test gate was added for this styling change.
- Reviewed live Garden filters/card alignment, full-screen menu -> Anniversary category -> event page navigation, and the 390px photo viewer. Escape closed the viewer and restored focus to the image trigger. No additional visual rewrite was warranted by those checks.
- The previously recorded React #418 hydration warning occurred again on the live Garden visit before this release. This styling task does not claim to fix it; see tickets 149/150.

## Delivery

- Implementation `4f59d40b399d2e03b43cd6618c2b93e53c25cd57` pushed on `codex/timer-two-rows-review`.
- [PR 95](https://github.com/narniagplus961127/our-memory-garden/pull/95) merged as `5405cfc8749ca9aafe48960fa05fbf09d9084686`.
- Production deployment `dpl_6aMELBqmt7wosf1sU2zvytX4bmhJ` is READY for that commit; canonical alias `our-memory-garden.vercel.app` is attached without errors.
- Live homepage check confirmed a 660px frame, three desktop columns, exactly two row positions, and pixel fonts on body copy, timer labels and card dates. The screenshot shows the date row above the clock row.
- No content/visibility changes. Local review services were stopped; temporary browser tab closed. Delivery notes are pushed on the working branch without a second production build.
