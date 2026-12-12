# Public delivery caching

Anonymous, unfiltered Home, Garden, event and category requests are rewritten to
an ISR route keyed by the live database revision. Cookies, Authorization, Server
Actions and filter/pagination queries retain the dynamic route. Administrator
controls and private pages are never included in shared output.

Migration 0029 adds a transactional revision and statement triggers for page,
navigation, category, homepage, ordering and photo changes. SQL-console changes
are covered as well as application writers; rollback also rolls back the key.
Revision checks are never persistently cached. A failed check returns no-store
503 rather than an old public page. A successful edit/privacy change selects a
new cache key immediately; unreachable old entries expire normally.

The internal route requires a domain-separated HMAC from Proxy, a matching live
revision and no authentication data. Encoded direct paths are also intercepted.
The HMAC is never returned to clients. The static 404 boundary uses the generic
header so per-request authentication cannot make ISR dynamic. Normal signed-in
routes retain live authentication and administrator controls.

Public navigation, categories and Garden facets use the same revision for
cross-request data reuse. There is one shared revision for this small garden:
an edit may invalidate other public pages too. No extra cache service is used.
`GARDEN_PUBLIC_CACHE=0` restores dynamic public routes; direct internal cache URLs
remain denied. Do not remove Proxy while older cache entries could remain.

## Display-only optimisation

`scripts/ops/optimise-display-copies.mjs` defaults to a metadata-only dry run for
three large currently public display copies. `--measure` reads those optimized
copies, never originals. `--preview` writes a local side-by-side comparison.
Apply only reviewed IDs with repeated `--photo-id=<uuid> --apply` arguments.
Copies with less than 15% savings are skipped.

The script writes a new immutable display key and all required thumbnails before
atomically switching a still-ready matching record. Originals and older copies
are retained; no library-wide read or rewrite runs. Replacement keys receive new
ETags while untouched files retain their previous ETags, avoiding a blanket
browser cache reset. Existing CDN entries can retain the earlier visual copy for
up to a day before the smaller version is used. The older objects remain as a
rollback copy and consume storage; they are not automatically purged.

Music playback remains in the root layout. Its settings popover is downloaded
only when opened; autoplay/gesture retry does not depend on that extra chunk.
Public document requests have a conservative 180/minute warm-instance limiter;
existing photo limits and authorization checks remain in place. Per-instance
limits and CDN caching are not distributed attack protection or billing caps.
