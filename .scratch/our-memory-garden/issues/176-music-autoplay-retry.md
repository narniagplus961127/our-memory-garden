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
