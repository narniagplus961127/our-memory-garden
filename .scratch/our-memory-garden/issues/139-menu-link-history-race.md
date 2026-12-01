# Menu page links close without navigating

Status: resolved
Type: task

## Reproduction

Live production at 390px: open the menu on `/`, tap Our Sweet Memories or Anniversary. The menu closes, but the URL and page remain `/`; no console error. Administrator sign-in uses a full navigation and is unaffected.

## Investigation

1. History traversal may overwrite a client navigation requested from the same popstate event.
2. Closing/remounting may discard the saved navigation callback.
3. The music player's document-level link handler may intercept the click.

The menu already prevents default and starts its own navigation, excluding the music handler. Next's installed App Router restores its route from popstate. The custom menu hook invokes navigation synchronously in its own popstate listener; listener order differs between development and production.

## Acceptance

- Internal page/category links navigate after the temporary menu history entry is consumed.
- Preserve Back-to-close behavior, submenu expansion, sign-in links and new-tab links.
- Keep the persistent audio element across internal public navigation.
- Exercise the real menu history hook with router restoration in both listener orders and verify production behavior.

## Diagnosis and fix

The real hook regression failed with menu-first listeners: `Navigation was overwritten: navigate → restore`, leaving `/` instead of `/garden`. Router-first listeners passed. This matches the live symptom and explains the silent development/production difference.

Defer the queued link callback to the next task after popstate dispatch, allowing every router history-restoration listener to run first. Both listener orders now yield `restore → navigate`. Repeated close requests do not navigate twice, and Back/Forward still close/reopen the menu. No timers or state changes occur for ordinary Back traversal without a queued link.

`node --test tests/runtime/menu-history.test.mjs`: 2 passed. The test mounts the actual hook in Happy DOM, already used by the editor; it is now an explicit development dependency at the existing pinned version.

## Delivery and live verification

- Production build, TypeScript, scoped formatting and diff checks passed.
- PR #84 merged as `5f5b08539e5b54acad275b35591f5dfd9be7e790`.
- Deployment `dpl_C7HWVMJjDxZfCH8Bo1FjDMkigcfy` is READY on the canonical website.
- Reran the original live reproduction at 390px: Our Sweet Memories now opens `/garden`; Anniversary opens `/category/anniversary`. Back returns to `/garden` with the menu closed. Opening the menu and pressing Back closes it without leaving the page. No browser errors.
- Music remains in the shared layout; no audio settings, content or database records changed.
