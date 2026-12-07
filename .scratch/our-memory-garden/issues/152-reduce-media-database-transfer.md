# Reduce image delivery and database transfer

Status: resolved
Type: task

## Scope

Implement the three approved improvements: request-scoped database read deduplication and narrower queries; measured lighter display copies for new uploads; shared public-image CDN delivery with live authorization before the cache. Keep originals and existing image bytes unchanged, preserve immediate public/private access checks, and do not add a service, paid dependency or deployment gate.

## Design and evidence

- Existing 320/640/1280px thumbnails, pagination, lazy loading, ETags and bounded per-process byte cache remain in use.
- Homepage metadata and content currently request the full page independently. Navigation fetches all public page/category addresses even when they are not linked.
- Image byte responses currently use private browser revalidation, with no shared CDN caching. Vercel Routing Middleware executes before its CDN cache, and targeted Vercel-CDN-Cache-Control can differ from private browser cache headers. Use that boundary for live permission checks rather than accepting delayed revocation.
- Music already redirects to signed storage URLs and does not need a Vercel-byte proxy rewrite.

## Implementation and verification

- Request-scoped React memoization deduplicates homepage reads and administrator validation. The managed-auth production-mode regression confirms one fresh upstream check for the homepage render and denies revoked sessions on subsequent requests. API routes explicitly validate their own request.
- Page metadata omits editor content, stable-ID redirects select only slug, and public navigation resolves only linked page/category IDs. Existing discovery, stable-address, nested-navigation, privacy and trash regression checks passed.
- New upload display copies fit 2048px at WebP quality 80. Thumbnails keep their widths, use quality 74 and are generated from the original decoded source with orientation applied. A three-photo local benchmark measured approximately 32% smaller display bytes and 7% smaller 640px thumbnails in aggregate. Side-by-side review looked close. Existing objects/originals remain unchanged; there is no backfill or full-library download.
- Shared Vercel CDN delivery is admitted only behind a live Node Proxy ready/public-usage check. Private/missing copies redirect before cache access to a separate uncached endpoint with normal administrator authorization. Library previews for known private copies use that route directly. A database outage fails closed, even when cache writes are disabled; encoded paths get the same gate.
- 17 focused service tests passed: media access/revocation, immutable originals, resumable downloads, discovery and navigation. The CDN regression also passed with rotated source metadata, no upscaling, forged admission headers and the uncached direct path. Managed Neon-auth runtime and fail-closed gate runtime regressions passed. Production build including TypeScript, formatting and diff checks passed.
- Hosted `pg_stat_statements` is unavailable; no extension was installed or statistics reset. A small aggregate of 15 active page rows measured average editor JSON around 4.2KB and maximum 5.6KB. Query projections/deduplication reduce that repeated payload; this is not a measured billed-egress total.

## Limitations and operations

- Cache hits still require a small live permission query and Proxy work; misses add that check before the existing route check. Browser/edge delivery still counts toward Vercel Fast Data Transfer. No guaranteed bill reduction or spending cap.
- `GARDEN_MEDIA_CDN_CACHE=0` stops new shared writes without removing the gate for existing entries. The CDN is enabled automatically only on Vercel with the existing secret, or explicitly for local regression. Originals, private bodies, errors, 304s and HEAD origin responses never opt into shared storage.
- Usage sampling measures origin responses, so cache hits are not counted as photo bytes there. See [delivery contract](../../../docs/photo-delivery.md).
- No production page visibility was changed. Local tests cover public → private transitions; hosted checks verify current public/private access and actual cache reuse.

## Delivery

- Implementation `35371e95fcf4e1b29d3fc20022afa58a2ba3fcf3` pushed on `codex/reduce-media-transfer`; [PR 96](https://github.com/narniagplus961127/our-memory-garden/pull/96) merged as `99f73e546b0c0b1f33980ae34aca0fa869342033`.
- Production deployment `dpl_HpYm5bT5GtJDnsmphcQXgwxBC3UP` is READY for that merge commit, with canonical alias `our-memory-garden.vercel.app` attached and no alias error.
- Repeated anonymous GETs for one existing 320px public thumbnail returned MISS → HIT → HIT, all 10,502 bytes with identical hashes and `Cache-Control: private, no-cache`. Internal admission and Vercel-only cache headers were absent from client responses.
- An existing private thumbnail returned an uncached 307 before cache access and 404 at the private endpoint, including a forged admission header. An anonymous original download returned 404. No production content, media bytes or visibility was mutated.
- Browser smoke check confirmed the homepage banner and listing images loaded, menu → Anniversary category → stable-ID link redirected to the current event address with its title/content, and signed-in Media Library private thumbnails loaded through `/api/media-access/`. Temporary filter cleared and review tab closed.
- Delivery notes pushed on the working branch without another main deployment.
