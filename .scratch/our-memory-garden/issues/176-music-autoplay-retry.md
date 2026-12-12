# Retry blocked music autoplay after interaction

Status: resolved
Type: task

## Request

Attempt music on opening the public website; if browser policy blocks it, retry
on the first real tap, click or keyboard activation. Keep music across public
page navigation and respect the visitor's saved pause and volume choices.

## Scope

No browser-policy bypass, muted-unmute trick, extra audio preload or new service.
Retry only after a policy rejection; network/media failures stay manually
retryable. Remove gesture listeners on success, failure or player cleanup.

## Answer

- The root-layout player attempts playback when ready, then retries synchronously
  inside a trusted click, touchend or Enter/Space activation after NotAllowedError.
  Capture listeners preserve the user's menu/link action and prevent missed
  events when a child stops propagation. No scroll or timer retry loop.
- Successful playback, ordinary media failure, saved pause or cleanup removes
  listeners. A pending attempt prevents duplicate touch/click retries. Public
  navigation retains the same audio element, position and volume.
- Production build/TypeScript, formatting, whitespace checks and 15 focused music
  runtime tests pass, including the actual player with policy-blocked media,
  public navigation, saved volume and a paused return from admin.
- Browser policy still controls audible autoplay. Real activation is simulated in
  runtime tests; physical Android Chrome is not directly tested.
- Delivered in PR #118: implementation `e018cab22cfaeba72775ecaf34f9851ba56f17dd`,
  production merge `dca6cb0253837db79e84647e10256d3f1bec10b1`. Vercel deployment
  `dpl_82VYwLBhz6FbMhybvcjW5pjZ9RTg` is READY on the canonical domain.
- Live browser check reproduced blocked autoplay after reload, then confirmed
  opening the website menu starts music. Playback continued from 6.18 to 6.64
  seconds while navigating Home to Garden. After Pause and reload, opening the
  menu left audio paused with no source/download. No console errors. The test
  browser's original paused preference was restored and temporary tabs closed.
