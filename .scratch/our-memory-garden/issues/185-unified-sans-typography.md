# Consistent sans-serif typography

Type: task
Status: resolved

## Request

Apply the approved recommendation: DM Sans throughout the frontend and dashboard,
with medium-weight headings and controls. Keep cursive accents optional rather
than rewriting authored romantic headings.

## Delivery

DM Sans now supplies both body and heading tokens, including the brand, cards,
menu, timer and Puck preview. Headings, primary menu actions, timer digits and
buttons use weight 500. The unused Lora face declarations and preload are removed;
its assets remain for compatibility. Regular preload transfer falls from 74,720
to 36,932 bytes. Existing authored styles retain precedence; no content is rewritten.

## Verification

- Production build and TypeScript passed; nine existing account-menu,
  editor-frame and public-loading runtime checks passed.
- Production-CSS fixture checked at 1440, 820, 390 and 320 px: no horizontal
  overflow, matching DM Sans / weight 500 inside the preview iframe, preserved
  two-line card reservation, 16 px mobile/tablet fields and 44 px controls.
- Authored Georgia styling remains unchanged.

## Limitations

Admin/editor responsive visuals used a local style fixture rather than an
authenticated production editing session. Chinese glyphs use native fallbacks.
Cursive remains an optional authored accent; no new text or accent font is added.
