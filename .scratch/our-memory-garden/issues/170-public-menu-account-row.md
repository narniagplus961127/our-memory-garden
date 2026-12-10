# Group Dashboard and Sign Out in the public menu

Status: resolved
Type: task

## Request

Replace the detached Sign Out action with a compact utility row containing Dashboard and Sign Out beneath the main navigation. Use small body text and icons, a single divider and muted Sign Out styling. Preserve confirmation and upload safeguards.

## Validation and delivery

- Signed-in browser review: Dashboard and Sign Out align in one row at desktop and 320 px, with matching 44 px tap targets and no horizontal overflow. A single divider separates account actions from main links.
- Dashboard opens the administrator dashboard. Sign Out opens confirmation with Cancel focused; cancelling restores focus and keeps the session.
- Both account/sign-out runtime checks and the final production build/TypeScript pass. Formatting and whitespace checks pass.
- Delivered in PR #114, implementation `b42fb40ae3c73173c92bf948eb343cc3a8235f9f`, merge `f57fc7e581da0ad2b4b0de50899635567b5f1aa0`. Production deployment `dpl_9PRfSqXZoyqWCVpEQ2B3UWongkWY` is READY on the canonical domain.
- Live visitor menu confirms separate main/account lists and compact 44 px Admin Sign In action. Signed-in flow was verified locally without altering a production session. Local preview and database are stopped.
