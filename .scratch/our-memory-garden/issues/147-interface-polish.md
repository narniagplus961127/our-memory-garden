# Refine spacing, frames, controls, loading and accessibility

Status: resolved
Type: task

## Scope

- Reduce the Garden's stacked mobile filter/card gap and standardize interface spacing without overwriting saved block settings or page content.
- Lighten wooden page-card frames; retain the pixel garden appearance.
- Align shared control sizes, icons, focus and disabled states across the public site, viewers and admin.
- Keep mobile music/admin shortcuts clear of photos by placing their controls in the sticky header. Preserve continuous music, permissions and desktop shortcuts.
- Match loading cards to their finished layout and retain image geometry on loading/failure.
- Review keyboard access, contrast and reduced motion. Verify locally, commit, push and automatically deploy. No plan/billing change or deployment gate.

## Implementation

- Collection heading/card spacing is 28px (12px heading bottom plus 16px grid inset), including mobile Garden filters. At 380px and narrower, filters stack to avoid truncating category text.
- Wooden page-card borders changed from 4px to 2px, inner edging from 2px to 1px, and padding from 8px to 6px. Hover keeps the lighter edge.
- Shared button sizing/focus rules use Button's size/variant attributes, which survive Radix trigger slots; icon controls are 44px and large controls 48px. Disabled opacity is consistent and viewer hover excludes disabled controls. Focus outlines change immediately, with white outlines on dark header chrome.
- Music and authorized garden tools dock in the sticky header at 1023px and narrower. At the narrowest signed-in sizes, the wordmark becomes visually hidden while its accessible name remains. Desktop shortcuts retain fixed placement. Only music controls are portalled: the audio element remains in the root layout across streamed navigation.
- Page-loading cards share finished frame, paper, grid breakpoints and 4:3 image geometry; the widget's loading count respects its selection/limit. Media skeletons match card padding/actions. Failed PhotoImage placeholders preserve supplied geometry/styles. Saved layouts, page content and original/optimized photo delivery are unchanged.
- Reduced-motion coverage now includes pseudo-elements; existing hover lifts remain preference-gated. No extra loading request, new service or paid dependency.

## Verification

- Typecheck and full format check passed; 11 existing music/menu/swiper runtime checks and the streamed-loading access/redirect service check passed.
- Browser inspected 320px, 390px and 820px layouts, signed-in mobile tools, music popover, photo viewer and admin action dropdown. No horizontal overflow; header/admin icon controls measured 44×44; Garden gap measured 28px. Music remained playing after an internal page transition, with the same track source.
- Keyboard Tab and Escape verified header and admin action focus/return. Settled focus outlines are white in the dark header and forest in admin content. Measured contrast: white/forest 8.21:1, text/panel 10.67:1, muted/parchment 5.19:1, focus/panel 4.61:1.
- A cold streamed route or legacy natural-size image can still change height when its content/dimensions are unknown; no artificial aspect ratio overrides authored image settings. No full-device reduced-motion emulation is available in the browser tool; CSS coverage was reviewed, with pseudo-element animations disabled by the preference rule.

## Delivery

- Production build passed after the final CSS review. PR 91 merged as `55d0dcfd0aa78fbab5955950135bdaaeffe01532`; Vercel deployment `dpl_F44Bh2V5bD4oCmoZtmLzLNsq82y1` is READY with that exact source commit and the canonical alias.
- Live anonymous Garden verification: mobile filter/card gap is 28px, thinner frames are present, music is a 44px header control, menu opens/closes with keyboard focus return, and there is no horizontal overflow. Desktop retains three columns and fixed music placement. Production content and account settings were not edited.
- Local servers were stopped and temporary viewport overrides reset. No new automatic deployment checks were added.
