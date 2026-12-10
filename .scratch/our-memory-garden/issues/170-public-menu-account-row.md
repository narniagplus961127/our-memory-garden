# Group Dashboard and Sign Out in the public menu

Status: claimed
Type: task

## Request

Replace the detached Sign Out action with a compact utility row containing Dashboard and Sign Out beneath the main navigation. Use small body text and icons, a single divider and muted Sign Out styling. Preserve confirmation and upload safeguards.

## Validation and delivery

- Signed-in browser review: Dashboard and Sign Out align in one row at desktop and 320 px, with matching 44 px tap targets and no horizontal overflow. A single divider separates account actions from main links.
- Dashboard opens the administrator dashboard. Sign Out opens confirmation with Cancel focused; cancelling restores focus and keeps the session.
- Both account/sign-out runtime checks and the final production build/TypeScript pass. Production release pending.
