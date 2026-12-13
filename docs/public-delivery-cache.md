# Public delivery caching

Anonymous, unfiltered Home, Garden, event and category requests are rewritten to
an ISR route keyed by live shared revisions and the requested page's identity,
version and visible metadata. Cookies, Authorization, Server
Actions and filter/pagination queries retain the dynamic route. Administrator
controls and private pages are never included in shared output.

Migrations 0029/0030 add transactional revisions and statement triggers for page,
navigation, category, homepage and visible photo changes. Valid SQL-console page
changes are covered as well as application writers; rollback also rolls back the key.
Revision checks are never persistently cached. A failed check returns no-store
503 rather than an old public page. A successful edit/privacy change selects a
new cache key immediately; unreachable old entries expire normally. If a revision
changes between Proxy rewrites, a valid internal request follows the fresh key
at most twice, then returns no-store 503 rather than a misleading cached 404.

The internal route requires a domain-separated HMAC from Proxy, a matching live
revision and no authentication data. Encoded direct paths are also intercepted.
The HMAC is never returned to clients. The static 404 boundary uses the generic
header so per-request authentication cannot make ISR dynamic. Normal signed-in
routes retain live authentication and administrator controls.

Public navigation, categories and Garden facets have separate revisions for
cross-request data reuse. Private drafts, unused uploads, photo names/labels and
administrator-only ordering no longer invalidate public output. A public body
edit changes that page's key, while listing/address/category changes still
invalidate dependent public output conservatively. Intermediate collection
writes do not take the shared revision lock: their page's final content update
does so after all media row locks. Statement transition tables also preserve this
order for multi-row updates. Editing collection internals directly must preserve
their revision/page-reference invariants, just as with History.

The legacy aggregate revision is retained for a safe rollout/rollback to the
previous deployment. Public writes can still serialize on that compatibility
row; this release avoids unrelated cache misses rather than promising zero lock
contention. No extra cache service is used.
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
