# Photo layout, framing, music controls and category balance

Status: claimed
Type: task

## Approved scope

- Increase mobile Photo Swiper image space by overlaying its existing arrows at the image edges; preserve all saved slider settings and desktop controls.
- Add optional desktop/mobile focal-point settings to Image blocks, retaining centered cropping when unset. Adjust the homepage banner framing with History if needed after visual verification.
- Replace the always-expanded public music controls with one compact trigger that opens the playback/settings panel. Preserve playback, saved pause/volume preferences and autoplay behavior.
- Center category collections with one or two cards without stretching them or changing Garden/widget ordering.
- Keep the existing pixel garden theme. No automatic deployment checks or unrelated content/media changes.

## Planned verification

- Validate new image fields and legacy content behavior; check desktop/mobile cropping and slider layouts, category lists, keyboard/touch music controls and playback continuity.
- Run scoped regression/service checks, typecheck, formatting and production build; commit, push, deploy and verify.

## Implementation and verification

- Mobile Photo Swiper arrows overlay the image edges at 760px and below. At 390px the photo grows from 224px to 293px; at 320px it remains within the viewport. Existing desktop/mobile slide counts, photo order, pagination and lightbox behavior are retained.
- Image layout now has optional desktop/mobile focal points and a bounded 120–2000px maximum height. Unset fields preserve the previous centered crop and 800px cap. The editor reset removes the framing override. Invalid or injected fields are rejected by the save/import validator.
- Public music now uses one compact 48px trigger and a keyboard-accessible popover. The same audio element remains mounted; closing the panel leaves playback running. Escape returns focus to the trigger, and the panel stays inside a 390px viewport.
- One- and two-card category collections center on desktop without widening cards; Garden and Page Grid layouts are unchanged.
- Checks passed: 22 runtime regressions before the final optional-height addition; all three framing runtime cases and the real save/render/validation service flow after that addition; five scoped category, Photo Grid and framing service cases; typecheck; repository formatting; production build. Desktop/mobile browser checks covered image controls, swiper navigation, music playback/focus and category alignment.
- Production release and the narrowly scoped homepage crop adjustment are pending. No CI, deployment gates, new media requests or schema changes were added.

## Known limitations

- Focal points apply to Cover fit. Mobile framing uses the existing 760px image breakpoint. Other images do not change unless their editor settings are updated.
- Browser autoplay restrictions still apply. Collapsing the music controls does not change saved playback/volume preferences.
