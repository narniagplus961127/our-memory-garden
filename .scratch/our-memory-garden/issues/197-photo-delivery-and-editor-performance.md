Status: resolved

# Photo delivery and editor performance

- Keep Photo Grid tile sizes and the Photo Swiper frame reserved. Request photos when they approach the viewport or receive keyboard focus. A static image fallback remains available with scripting disabled.
- Carry loaded editor batches forward after a confirmed caption or alt-text edit. Newer or conflicting revisions still reload the batches. The editor canvas can still refresh its first batch.
- Stream collection blocks independently from the rest of the album. Subsequent photo requests can reuse the total for their revision, and the final batch corrects it from the returned rows.
- Keep live photo visibility checks in both Proxy and origin. Check current indexed collection entries first, then look at direct image, gallery and cover references when needed. No migration or shared authorization cache is required.

## Verification notes

On the local PostgreSQL fixture, 20 sampled photos produced matching visibility results. The median of 16 collection lookups was 36.5 ms with the original view and 0.54 ms with the current-only lookup. This measures PostgreSQL execution on the fixture, excluding network and hosting time.

The older photo-grid browser journey still expects an entrance animation on a visible photo, which the current motion code intentionally skips. The focused workflow checks multiple loaded batches and below-the-fold photos separately.
