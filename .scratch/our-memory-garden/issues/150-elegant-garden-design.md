# Refine the public garden design

Status: claimed
Type: task

## Scope

Apply the six approved refinements: quieter plant/pattern backgrounds; lighter consistent paper/photo frames; pixel headings with readable companion body typography; one compact wooden timer frame; consistent spacing/text widths; calmer dark-green controls and motion. Preserve authored settings, photos, full-width banners, public/private behavior and the existing pixel garden identity. Verify desktop, narrow mobile and editor preview, then deploy automatically.

## Answer

- Background: softer, more widely spaced dots and plant tiles across public pages and the full-screen menu; no new artwork or asset downloads.
- Frames: thinner wooden card/quest-board edges, smaller pins/tape, lighter parchment and softer shadows across Page grid, Photo grid and both swiper blocks. Photo grid mount measurements are updated with the paper padding so masonry positions remain accurate.
- Typography: pixel headings/navigation/counter digits retained; system body and Chinese font stack for reading copy, dates and captions. Authored font, colour, radius, spacing and animation settings retain inline precedence.
- Live Count Up: one shared wooden frame, six columns on a wide canvas and three per row in narrow containers. Calendar/total-days, hidden clock, custom colours, sizes and alignment options remain supported. Only the visual presentation changed; no timer content or settings were rewritten.
- Spacing: consistent section rhythm, quieter card labels and readable paragraph widths while full-width banners and authored padding remain intact.
- Controls/motion: consistent forest actions and softer shadows; dot pagination remains compact; paper hover scales reduced and card lift is 3px. Fade-in moves down 5px over 360ms; rolling digits use 180ms. Existing reduced-motion guards remain in place.

## Verification

- Production build and TypeScript checks passed. Formatting and diff checks passed.
- Local browser review at desktop size, 768px tablet and 320px mobile. Document width equalled scroll width at both narrow widths (753px/305px after scrollbar); no horizontal overflow.
- Timer fixture covered English/Chinese calendar values, total days, hidden clock and days-only layouts. Default white and configured blue digits were inspected; custom size/colour settings are retained. Narrow six-value counters use exactly three columns.
- Complete local layout fixture covered full-width image, headings, bilingual body copy, Page grid cards, Photo Swiper, Photo grid and action button. Pixel heading and system paragraph font families were verified in computed styles.
- Photo Swiper next, viewer opening, zoom, next-photo and Escape dismissal worked; focus returned to the photo trigger. Full-screen menu opened and Escape restored focus to its trigger. No captured console errors/warnings in that local check.
- No deployment gate or new dependencies; no production page content, photos, visibility or billing settings changed. A local fixture setup initially failed validation because its field names were wrong; fixture fields were corrected without relaxing application validation.

## Delivery

Ready for commit, push and automatic deployment. Live editor preview verification follows release.
