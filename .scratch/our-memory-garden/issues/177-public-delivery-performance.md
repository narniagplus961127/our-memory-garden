# Public delivery performance and origin-transfer savings

Status: needs-info
Type: task

## Request

Apply the five approved improvements: cache anonymous public output, reuse shared
navigation/category data, selectively optimise large requested image copies,
defer optional public controls, and enforce conservative media abuse limits.

## Boundaries

- Current public/private checks must run ahead of cached content. Administrator
  pages, authenticated output, private photos and originals stay protected.
- No whole-library original downloads, new service, paid-plan requirement,
  automated deployment gates, backup or alert feature.
- Measure representative images and validate privacy, navigation, loading and
  music continuity before production delivery.

## Implementation evidence

- Anonymous Home/Garden/event/category output uses revision-keyed ISR behind a
  live Proxy check and internal HMAC. Authenticated and filtered requests remain
  dynamic. Migration 0029 changes the revision transactionally, including direct
  SQL edits. Shared public navigation/categories/facets reuse that revision.
- Local production Home and Garden returned MISS then HIT. Regression checks
  pass for immediate text edits, public-to-private revocation, a replayed old
  internal proof, administrator bypass, filtered reads and transaction rollback.
- Six combined service checks passed for that flow, image CDN/private access and
  public metadata/discovery. Fourteen focused runtime checks and three gate
  checks passed. The production build/TypeScript passed.
- The music panel's deferred chunk is 9,481 bytes (3,511 gzip) and is absent from
  initial page HTML. Playback and gesture retry remain in the root layout.
- Three large public display copies measured 2,193,126→1,222,282,
  1,955,318→1,103,340 and 1,939,536→1,151,610 bytes: 41–44% less. A local
  side-by-side comparison looked close. Apply is still pending; originals are
  never read/changed. Untouched photo ETags are preserved.
- Per-instance public document reads are limited to 180/minute before database
  work. Platform media enforcement is still pending its rollout check.

## Platform rollout

- Additive migration 0029 applied to the confirmed hosted garden database.
- Reviewable implementation `3c3172dbfd09e634519e262ed1fe8ae31d8ab184`, draft PR #119.
  Manual preview `dpl_5G5vcoxNdSA56P8oKD7cVfCLu5GY` is READY at the same SHA.
- Media rule `rule_garden_media_read_rate_limit_o3dYZy` is valid, active and
  log-only at 2400/minute/IP. A preview-only 5/minute rehearsal was staged, then
  restored to the non-blocking rule after preview fetch was rejected.
- Automatic approval review rejected protected-preview fetching because the tool
  may create a temporary share link and expand access. No alternative grant or
  bypass was attempted. Explicit permission for that share link is needed before
  the WAF blocking rehearsal and production enforcement can be completed.
