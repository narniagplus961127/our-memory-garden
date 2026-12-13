# Filter feedback, authentication titles and CSP observation

Type: task
Status: resolved

## Request

Implement the approved smaller review refinements: compact Garden pending/result feedback, descriptive authentication titles, report-only CSP that preserves editor styles/embeds, and bounded CSS consolidation in touched areas.

## Delivery

Garden filters now announce pending work and the displayed result count without
claiming it is a total count. The 400ms debounce, IME composition, history and
auto-apply behavior remain. Sign In, Forgot Password and Reset Password have
distinct, no-index titles. Shared filter CSS owns its mobile breakpoint instead
of a later theme override; broader legacy CSS cleanup remains incremental.

Added a report-only site CSP that permits existing inline editor styles/scripts,
photo blobs, self-contained embeds and HTTPS uploads. It has no collector,
reporting service or per-request nonce, so it preserves static delivery and adds
no telemetry endpoint. It does not enforce blocking; tightening sources/nonces
requires observing compatibility first. The embed's enforced sandbox/CSP remains.

Browser-checked local desktop/mobile automatic filters, empty results and clear,
no overflow at 390px, descriptive authentication titles and working forms. No
captured browser errors/warnings in that sample. No paid service, automatic
alerting or deployment gate was added.

Released in PR #121 on 2026-12-13. Production mobile check confirms 14 memories,
automatic empty results, clear filters, no horizontal overflow and the Sign In
tab title. The sampled browser produced no captured errors/warnings; public,
private and error HTTP responses include the report-only policy. Temporary tabs
and viewport overrides were closed/reset, and local helpers shut down cleanly.
