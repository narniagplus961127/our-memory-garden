# Selective public caching and read protection

Type: task
Status: resolved

## Request

Implement review 179's concurrency, cache selectivity, public JSON read limits and precise cache-outage regression coverage. Preserve immediate privacy revocation, raw SQL changes and existing photo-grid content.

## Plan

- Stop revision writes on intermediate photo-grid tables; use the final transactional page update.
- Scope page content revisions separately from shared navigation, categories and listing data; ignore unused uploads, photo labels and private drafts.
- Preserve the legacy revision for the already-deployed renderer during rollout.
- Throttle public JSON reads before authentication/database work and bound pagination.
- Verify concurrency, scoped invalidation and fail-closed behavior using local fixtures before deploying.

## Delivery

Implemented migration 0030 and scoped public cache keys. Private/unused media
writes and public body edits no longer invalidate unrelated public output.
Navigation, categories and facets use separate data revisions. Legacy aggregate
revision remains for deployment compatibility; public shared writes can still
serialize. Intermediate grid writes no longer invert revision/media locks.
Statement transition tables defer shared locks until all row locks are acquired.

Added early shared JSON read limits, bounded selections/offsets, a precise
anonymous revision-outage regression, and bounded cache-revision retry. Integrated
parallel tests exposed a transient false-404 race during public edits; Proxy now
follows the fresh key rather than trusting old output or weakening privacy.

Local checks: real grid-copy path under a contested media lock, selective key
changes, private revocation, direct/encoded internal URL denial, no-store outage
responses, and valid-proof-before/revoked-proof-after behavior. Production-mode
cache and concurrency/import checks complete before release. No original-photo
scan or production fixture edits are needed.

Production migration/release evidence is appended after deployment.

## Production delivery — 2026-12-13

Migration 0030 applied transactionally to the confirmed hosted garden after
checking the exact legacy trigger/function baseline. No page content, account,
original photo or display object was changed. PR #121 merged at
`4bc2c403ae914af4483135255a39f576f161d007`; production deployment
`dpl_6dWyMDS7qdzv6FgesaooV65ioEZb` is READY at that exact SHA and canonical alias.
Anonymous public pages return 200, administrative/library/template reads remain
protected, internal cache URLs remain 404, and report-only CSP/framing headers
are present. A five-minute production error/fatal-log query returned no records.
Firewall version 6 remains Log-only; ticket 183 records the separate access
approval needed for its preview rehearsal.

## Verification notes

Final production build/TypeScript passed. Nine cache/gate/read-limit runtime
checks and the real SQL grid-copy regression passed. Thirteen existing concurrent
save checks passed; cache-hit/privacy and template-import checks passed separately.
Cache-hit assertions require catalogue isolation: a parallel publishing suite
legitimately changes the shared listing key and can produce MISS. Repeated fixture
logins also reached the existing 30/minute authentication guard; checks were
completed after cooldown without disabling or loosening that protection.
