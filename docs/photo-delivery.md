# Photo delivery and transfer costs

Both object buckets stay private. Each image request checks current ready-photo status and public page usage; otherwise it must pass current administrator authorization. Missing photos and unauthorized reads return 404, including requests that present a previously valid ETag. A public optimized photo does not require a managed-auth request. Original downloads always require administrator access and remain private/no-store.

Optimized images, including private editor previews, use private/no-cache plus immutable ETags. Browsers must revalidate every reuse; a permitted unchanged image receives 304 without a photo body. Shared delivery on Vercel uses a separate cache policy, described below. No reusable signed object-download URL bypasses visibility changes.

## Shared delivery with live access checks

The narrow media Proxy runs before Vercel's CDN. Every optimized GET/HEAD checks ready status and current public usage in PostgreSQL. Public GET 200 responses can be held at the Vercel CDN for one day, while browser responses retain private/no-cache. Private or missing photos receive an uncached redirect to `/api/media-access/:id/:kind`; that endpoint performs normal live administrator authorization and never writes shared cache entries. The Media Library uses that endpoint directly for known private photos to avoid the redirect. Originals remain on their existing protected download path.

Proxy strips caller-supplied admission headers. Only an internal HMAC, using a domain-separated existing server secret, permits origin responses into the CDN. It is not a photo access token. Each cache hit still passes the live Proxy check; permission decisions are never shared or cached. Encoded URL segments receive the same check. Database failures return uncached 503 rather than falling through to a formerly public image.

CDN writes are enabled automatically on Vercel when the existing auth cookie secret is configured. `GARDEN_MEDIA_CDN_CACHE=0` disables new writes, but deliberately leaves the live gate in place because old entries may remain. Do not remove the gate while those entries can still be served. Local regression runs explicitly opt in with `GARDEN_MEDIA_CDN_CACHE=1`; other hosts do not opt in automatically. The CDN-specific header is consumed by Vercel. Confirm actual reuse using repeated GETs and `x-vercel-cache: HIT`, not just the configured header.

CDN hits avoid the photo origin response/storage body but still incur a small permission query and Proxy work. Cache misses perform that check plus the existing route check. Client-delivered bytes still count toward Fast Data Transfer; this is not a spending cap. Application usage sampling measures origin responses, so CDN hits will not appear as photo bytes in that estimate. Private previews remain uncached at the CDN.

The live permission lookup checks indexed collection entries and the page's saved grid revision first. For loose images and older galleries, it checks current public content and the cover fields directly. Both paths exclude historical, private and deleted page references.

On public pages, Photo Grid starts thumbnail requests as tiles approach the viewport. Photo Swiper holds its initial thumbnail requests until the carousel approaches the viewport, then keeps neighboring slides available for swiping. Public Page Grid blocks render their card links, dates and descriptions on the server. Page cards reserve a 4:3 cover and start requests within 180 px of the viewport. The first available cover on Garden and category listings loads at high priority. Keyboard focus can activate a deferred photo, card cover or carousel. With scripting disabled, the initial photo markup remains available with browser-native lazy loading.

## Image copies and database reads

New uploads produce a stripped WebP display copy fitting within 2048 × 2048 at quality 80. Width candidates remain 320/640/1280px, at quality 74, generated directly from the uploaded bytes with orientation applied. This avoids recompressing an already compressed display copy. Small images are not enlarged. Originals remain byte-for-byte unchanged. Existing ready photos are not rewritten or backfilled.

A three-photo local comparison against the old 2560px/quality-82 display and quality-78 thumbnails measured approximately 32% smaller display bytes and 7% smaller 640px thumbnails in aggregate. A side-by-side review looked close; savings and perceived quality vary by image. This sample is not a prediction of the total bill.

Homepage metadata/content and administrator reads are deduplicated only within a React render request. API authorization remains fresh. Page metadata queries omit editor content; stable page redirects fetch only the address. Navigation resolves only referenced page/category IDs. None of these optimizations retain another visitor's authorization or stale cross-request page visibility.

## Existing protections

After live authorization, optimized copies up to 1 MB can reuse server memory on a warm application process. The byte cache is LRU, at most 32 MB and 256 entries, and expires after five minutes. Larger copies and originals stream from storage. Permission decisions and failures are never cached. Completed photo keys are immutable, and deleted/deleting photo records cannot access retained bytes. No shared database cache or additional billed service is introduced.

Simultaneous cold reads of the same optimized object share one storage load per warm process. Coordination holds at most 64 pending keys; saturation falls back to independent reads. Failed loads clear pending state and can be retried. Unknown-length and oversized objects keep independent streams, and original downloads never share this cache. Every caller completes its own access check before joining a load. This saves storage reads, but separate HTTP 200 responses still count toward Vercel transfer.

Public page listing cards and legacy Gallery thumbnails offer 320/640px candidates, capped at 640px. Page banners, image blocks, Photo Grid, Photo Swiper and zoom sources retain their existing larger candidates. No saved content or original photo is changed. A production sample measured 34,758 bytes at 640px versus 115,716 bytes at 1280px; savings vary by photo. All 1,136 ready photos already had these variants on 2026-12-03, so no original-library read or regeneration was needed.

Photo routes also implement HEAD with the same live access checks and storage metadata only; no object body is downloaded or counted as photo-delivery bytes. A failed shared image makes one bounded, same-origin HEAD check to distinguish unavailable (404/410) from transient/unknown failure. It never diagnoses an external URL or automatically retries image bytes. Standalone images/viewers offer Retry photo; thumbnails inside existing buttons point to their viewer or Details to avoid nested buttons. Retry keeps the same privacy checks and only bypasses that browser request's cached failure. An unavailable photo may have been removed or its access changed; a temporary error must not claim permanent deletion.

New uploads store WebP card crops at 320, 480 and 640 px in the private display bucket. The upload becomes ready after these copies are written. The card route keeps the live access check and reads the requested crop on a cache miss. Older photos use the on-demand crop path until their crops are stored. Staging cleanup and photo deletion include the corresponding crops.

The one-off `scripts/ops/backfill-card-previews.mjs` accepts up to twelve explicit `--photo-id=<uuid>` arguments and reports eligibility using only database metadata. With `--apply`, it prepares the three existing card sizes for current public covers from the same optimized inputs as on-demand delivery. The photo retains its display key and browser ETags. The backfill records the matching display key only after all three crops are written. Re-running the same batch skips completed photos, and a missing crop can still be built on demand. Migration 0031 must be applied before deploying the reader or running the backfill.

These changes reduce managed-auth calls, repeat storage downloads, and repeat origin response bodies. Cold CDN entries and first photo downloads still use storage and Vercel Fast Origin Transfer. A separate media service with revocable access would be needed to remove Vercel from the byte-delivery path entirely; ordinary reusable signed URLs without a live gate do not satisfy the current immediate-revocation boundary.
