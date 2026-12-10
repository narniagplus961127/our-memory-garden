# Refine Modern Garden spacing and protect sign-out

Status: resolved
Type: task

## Request

Review the Modern Garden release, reduce the oversized footer and separate Sign Out from navigation or ask for confirmation to prevent accidental clicks.

## Findings and changes

- Live footer is 97.8 px tall because outer and inner vertical padding accumulate. Remove the outer padding and use one compact safe-area-aware text inset.
- Sign Out currently acts immediately without active uploads. Always show the shared confirmation dialog, preserving the stronger warning for unfinished photo/music uploads. Cancel must not stop queues or make an authentication request.
- Separate Sign Out with extra spacing and a divider in the public menu and admin desktop/mobile navigation.
- Fix the music trigger's rounded shape being overridden by shared button styling, and remove the stray underline on active admin navigation.

## Validation and delivery

- Build/TypeScript, changed-file Prettier and `git diff --check` pass.
- All 5 focused runtime checks pass. Idle and active-upload sign-out both require confirmation; cancelling makes no authentication request and stops no uploads. Failed sign-out/retry and safe successful cleanup remain covered. Mobile menu dismissal and public-menu history navigation remain covered.
- Browser: desktop admin sidebar has a clear gap/divider below Settings. Clicking Sign out opens the confirmation with Cancel focused; Cancel restores focus and keeps the session. The same popup works inside the public menu at 390 px, and returns focus to its Sign Out button when cancelled.
- Footer measured at 49.8 px in the local browser (previous live height 97.8 px); no mobile horizontal overflow. Music button selector now targets retained `data-size`, since Radix replaces `data-slot` on the popover trigger.
- Local UI checks used webpack dev after the local Turbopack preview repeatedly hot-reloaded; the production Turbopack build passes. No production account was signed out and no content/data migration is required.

## Delivery

- Merged [PR 111](https://github.com/narniagplus961127/our-memory-garden/pull/111); implementation `148a2152ffa699bab3757e680c252acba7418769`, production merge `063735590c1ea2a6f67dce04a975aa23a3a89100`.
- Vercel deployment `dpl_291TKxnatU1D7pYnhRCeRv4NYaPD` is READY and assigned to `our-memory-garden.vercel.app`.
- Live browser review confirms a 49.8 px footer, 50% music-button radius, no horizontal overflow and no captured errors on Garden. Local preview and test database stopped; production accounts/content remain untouched by verification.
