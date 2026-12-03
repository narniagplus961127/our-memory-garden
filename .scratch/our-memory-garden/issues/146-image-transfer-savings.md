# Reduce repeated image transfer and review free-plan delivery protection

Status: resolved
Type: task

## Scope

- Audit conditional requests and repeat image downloads, image sizes for cards/pickers/viewers, and storage/CDN delivery options.
- Apply measured improvements while retaining private-image checks on every request, original downloads, existing page settings and upload behavior.
- Inspect/stage appropriate image-endpoint firewall protection within Hobby limits; do not introduce a Pro-only dependency or a paid external service.
- Check the existing once-daily maintenance job for Hobby compatibility. No automatic deployment checks or CI changes.

## Baseline

- 1,136 ready photos, all with 320/640/1280px thumbnail coverage. Originals total approximately 2.387 GB; 2560px display copies total 0.632 GB (average 556 KB).
- The app's sampled last-seven-day counters estimate 0.514 GB of thumbnail responses and no sampled 304s. These are not complete provider billing metrics.
- Optimized media currently uses `private, no-cache` with an ETag and live database access checks. Warm-process optimized byte caching reduces storage reads but responses still pass through Vercel Functions.
- Vercel has one existing custom authentication monitoring rule. Hobby supports up to three custom rules and one rate-limit rule; existing maintenance schedule is once daily.

## Measured findings

- A live 320px thumbnail returned 10,502 bytes; a repeat request carrying its ETag returned HTTP 304 with zero body bytes. Conditional delivery already works and must retain live access checks.
- Parallel cold reads currently each reach object storage before the byte cache is filled. Share in-flight optimized reads within a process while keeping authentication outside the shared work, bounding concurrency and excluding original downloads/HEAD bodies.
- Public listing cards currently offer 1280px candidates. Limit these previews to 640px; keep larger page images and zoom sources available. Existing 320/640 variants already cover every saved photo, so no library-wide reprocessing is necessary.
- Audit all existing Vercel settings for a future Hobby downgrade. Do not switch the user's plan or introduce a paid service. A separate image CDN remains an assessed option; caching image responses publicly must not weaken immediate private-photo access checks.

## Implementation and verification

- Added bounded per-process sharing of simultaneous optimized storage reads after each caller's live access check. Original downloads, unknown/large streams and HEAD behavior remain unchanged.
- Capped public listing and legacy Gallery previews at 640px. A measured sample is 34,758 bytes at 640px versus 115,716 bytes at 1280px. All saved photos already have variants; no bulk original read or regeneration.
- Five cache runtime tests pass (including concurrent reads and retry after failure). Nine real local media/privacy service checks pass, including revoked public usage after warming the cache. Typecheck, full format check and production build pass.
- Existing ETag delivery returned live 304/zero bytes. Keep mandatory revalidation to preserve immediate private access changes. A separate CDN is deferred because it needs equivalent revocable authorization; no new provider or paid service is added.
- Hobby audit recorded in `docs/production-operations.md`: application functions and daily cron fit Hobby; usage limits remain the risk. Browser settings confirmed Fluid enabled, Standard function CPU, single Singapore region and default 300s duration. Optional Pro settings are enabled: Elastic builds, immediate concurrent builds and Observability Plus. These can be replaced by Basic/queued builds and basic monitoring on Hobby. Plan and project settings unchanged.
- Media monitoring proposal is saved as `scripts/ops/media-read-monitoring-rule.json`. The connector applied a nonblocking rule directly instead of staging; it was removed. Retain the existing auth monitor, and let the owner review/publish any future firewall draft. No new media enforcement or paid rate-limit usage remains enabled.

## Delivery

- PR 90 merged as `a1e48f71d782f0798e09ced19666959bd027b2e2`; production deployment `dpl_EUMq3UfTX2V9Nzw6D2aBfsWss25m` is READY with the canonical alias and matching source commit.
- Live Garden browser check: the first four listing photos loaded successfully from `thumb-640`, displayed about 315px wide, with only 320/640 candidates. Existing public page links render correctly.
- Original firewall state was verified restored (version 3, single valid authentication log rule). Firewall proposal publication/enforcement remains a separate owner action after traffic review. The application work and Hobby audit are complete; no plan change was made.
