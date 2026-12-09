# Clear account labels and front-end sign out

Status: resolved
Type: task

## Scope

- Use title-case `Admin Sign In` and `Dashboard` in the front-end menu.
- Add `Sign Out` for signed-in administrators, styled like the other wooden menu signs.
- Share dashboard sign-out behavior, including upload confirmation, session cleanup and retry on failure. Keep visitors' sign-in destination and administrator authorization unchanged.

## Changes and evidence

- Visitor action is `Admin Sign In`; signed-in actions are `Dashboard` and `Sign Out`. Sign Out is a native button styled through the same wooden-sign layout, hover and focus selectors as links.
- Shared sign-out hook/confirmation used by admin sidebar and public menu: check live photo/music queue state, confirm before stopping unfinished work, prevent duplicate submissions, clear editor recovery only after successful logout, and retain an actionable connection error on failure. Recovery implementation loads on demand.
- Runtime checks cover visitor/admin labels and destinations, absent visitor logout, pending/retryable upload confirmation, safe cancellation, failed logout, retry and successful cleanup/redirect.
- Local browser checks show matching wooden signs on desktop and 390px mobile. Clicking Sign Out returned the isolated test browser session to `/login` without captured errors. No production account was signed out.

## Delivery

Production build/TypeScript and changed-file formatting pass. Account-menu implementation `0e28aae` delivered with ticket 164 in [PR 109](https://github.com/narniagplus961127/our-memory-garden/pull/109), production merge `c8c5e52b096569860258dc9e0bf5eec7e79db602`. Vercel deployment `dpl_GQZMeYHmEkVyaQnDxGFXgStcTcfZ` is READY. Live visitor menu shows `Admin Sign In`; Dashboard/Sign Out styling and successful logout were verified with isolated local sessions.
