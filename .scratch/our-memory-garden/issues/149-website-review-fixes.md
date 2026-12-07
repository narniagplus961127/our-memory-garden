# Website review: reliability, performance and security

Status: resolved
Type: task

## Scope

- Review public browsing/navigation/viewers, admin/editor/media workflows, server boundaries, data access and dependency security.
- Reproduce concrete defects, make bounded fixes, verify them and deploy automatically. Preserve authored content, privacy, stored photos, theme and billing settings.
- Record evidence and remaining limitations. Do not introduce deployment gates, backup schedules, alerts or speculative rewrites.

## Answer

- Fixed a production rendering error reported in Vercel logs: managed Auth could refresh/clear a cookie during a Server Component session read, throwing “Cookies can only be modified in a Server Action or Route Handler.” Server rendering now uses the SDK's public context adapter for read-only, freshly verified session reads. API routes retain writable cookie handling. Administrator membership is still checked against the live allowlist.
- Added authenticated byte-range responses for original photo downloads. A local 5 MiB fixture previously returned the complete original with HTTP 200 for a 32-byte request; it now returns HTTP 206 with exactly the requested bytes. Suffix/open-ended ranges, If-Range, invalid ranges and anonymous access are covered. Original responses remain private/no-store and never bypass authorization.
- Fixed stale Photo Swiper errors when returning to an already loaded slide after a failed batch. Shared photo-batch requests now have a 20-second deadline and clear connection/timeout messages, without automatic retries or additional background requests.
- Stabilized admin timestamps in Asia/Kuala_Lumpur across server/client time zones. Calendar page dates remain unchanged. The previous timestamp output differed across UTC and Kuala Lumpur around midnight.
- Updated indirect production dependency ws from 8.22.0 to 8.23.1, addressing [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr). This is dependency hardening, not evidence of an exposed vulnerable WebSocket endpoint.

## Verification

- 29 browser-independent runtime checks passed, including real-source React hook recovery, request timeout/cancellation, byte-range boundaries and cross-time-zone dates.
- 22 existing local service checks passed for uploads, pagination, private/public photo access and revocation, conditional responses, concurrent edits, history and archive rollback.
- New original-download range service check passed against local S3 with a 5 MiB image fixture.
- Managed Neon SDK runtime regression passed against a fake upstream and local Postgres: sign-in, refresh cookies, expired sessions, public browsing, administrator API access and revoked-cookie/private-photo denial. The refresh-cookie Server Component assertion failed with HTTP 500 before the fix and passed afterward.
- Production build, type checking, formatting and git diff checks passed. Production dependency audit reports zero advisories.
- Browser review covered public Garden at 320px, menu links/Escape/focus restoration, category cards, anniversary page/banner/Photo Swiper and local admin list sorting at 390px. No horizontal overflow was observed in those checks. No speculative theme rewrite or authored-content update was made.
- Checks are manual task verification; no deployment gate, scheduled backup or unattended alert was added.

## Known limitations and follow-up

- One React #418 hydration warning appeared on the first production Garden visit. Fresh production and local repeats did not reproduce it. No unproven fix or warning suppression was added, and the admin timestamp fix is not claimed to explain that public warning.
- Full audit still reports four development-only findings under the loopback-bound local s3rver emulator. It is not imported by the deployed application. The audit's proposed forced downgrade was not applied.
- Existing process-local rate limits are not distributed spend caps. Provider/firewall/billing settings were not changed.
- Next's installed Node response adapter strips Content-Length. Resume verification uses Content-Range and exact returned bytes. A real authenticated Vercel original download was not exercised; the large-file check used local storage.
- The review is not an exhaustive device or failure matrix. Large editor modules and media-usage JSON scans remain potential future work when measured behavior warrants it.

## Delivery

- Implementation commit: `a05c86aba3469bea17aad6b28281970130840bd1` on `codex/website-review-fixes`, pushed to the requested repository.
- [PR 93](https://github.com/narniagplus961127/our-memory-garden/pull/93) merged as `73b5a0e1f889afc704a725dbb3055e45e697e0c6`.
- Production deployment `dpl_HSdWbN193QmH8u8CWEHteDh9V7jK` is READY with that exact main commit; canonical alias `our-memory-garden.vercel.app` is attached, with no alias error.
- Post-release browser smoke check: Garden displayed its filters and 14 page links; sign-in displayed the email/password form. Both visits had no captured console errors or warnings. Authenticated production downloads and a real managed-session refresh were not exercised; their regression checks used the local test runtime.
- Local review services were stopped after verification. This delivery note is pushed on the working branch without triggering an additional production build.
