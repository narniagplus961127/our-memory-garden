# Reserve content space on uncached page loads

Status: resolved
Type: task

## Scope

- Prevent the shared footer appearing directly below the header before an uncached page finishes its initial data checks.
- Reserve a viewport-sized public shell, keep the footer hidden while real content is pending, and retain content-only loading feedback.
- Preserve mounted header/music, existing content skeletons, privacy checks and HTTP status handling. Verify pending/hidden/skeleton/ready states, build and live layout; commit/push/deploy.

## Answer

- The shared public shell could stream before the route's initial data checks reached its content boundary. With no main element yet, the footer collapsed beside the header.
- Added a persistent content frame in a viewport-height flex shell. CSS reserves the remaining space immediately, shows a lightweight status while the route slot is empty, and hides the mounted footer until a committed, non-placeholder main is present.
- Kept data/auth boundaries in place; no extra requests, client timers, animation, or header/footer skeletons.

## Evidence

- Regression check first failed on the empty route slot; now covers empty, hidden stream, hidden main, skeleton and ready states.
- All 11 focused loading, public-shell, navigation/history and music checks passed. Production build, typecheck, changed-file formatting and diff checks passed.
- Local Chrome: short desktop page fills the viewport with footer at the bottom; Garden-to-event navigation and 390px mobile content show one header, main and footer, hidden loading status, visible ready footer, and no captured console errors.
- Anonymous local missing and private page requests remain HTTP 404.

## Limitations

- This removes the premature-footer flash; it does not accelerate the underlying initial data fetch or guarantee zero shifts in arbitrary editor content. No CLS or speed-score claim.
- Conditional loading/footer rules use modern CSS `:has`. Older browsers retain the reserved flex layout with the ordinary visible footer.

## Delivery

- Implementation `85fcb43115b9e12a16e88d0046883e4f9585a421` delivered through [PR 105](https://github.com/narniagplus961127/our-memory-garden/pull/105), merge `55b5a456c8c9b383c82b65db4186bd241b08c7a6`.
- Production deployment `dpl_7jJSMTMQ4WvVXDGDma1Nv9tru7So` is READY for that merge, with the canonical alias attached and no alias error.
- The initial live browser check was blocked by the automatic approval account usage limit. After the limit reset and the user resumed, verified Garden → His Birthday 2025 on the live site using the in-app browser (Chrome was no longer connected).
- Live styles confirm a flex shell, growing content frame, one main/header/footer, hidden ready-state loading message, and visible ready footer. Event navigation completed without captured console errors. At 390px there was no horizontal overflow. Viewport reset and temporary tab closed.
- Local preview, photo fixtures and database stopped. Delivery notes pushed on the working branch without another production build.
