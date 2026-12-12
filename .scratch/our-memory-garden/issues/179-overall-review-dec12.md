# Overall website and architecture review

Type: research
Status: resolved

## Request

Review the live website and implementation after the responsive typography and public-delivery releases. Cover design, navigation, accessibility, administrator saving/import/upload paths, authorization, performance and transfer usage.

## Scope and constraints

- Baseline: deployed main `1093145c705aaccd80eaba52825cdb9050285483` (PR #120).
- Read-only production inspection. No production content edits, account changes, firewall enforcement or preview-sharing changes.
- Any concurrency experiment uses isolated local fixtures. No reads of the original-photo library.
- Record confirmed findings separately from optional refinements; do not infer a security breach from missing defense-in-depth controls.

## Answer

The sampled live public flows work. A local concurrency reproduction found a
real lock-order failure introduced by the shared public-revision trigger. There
are also confirmed gaps in public JSON throttling and cache selectivity. These
deserve priority over another visual redesign. This ticket completes the review;
it does not mark the findings below as fixed.

### 1. Medium — opposite lock order can fail a grid restore

`src/lib/server/photo-grids.ts:39` inserts a new `photo_grids` row before taking
`FOR SHARE` locks on the source grid's media rows. Migration 0029's statement
trigger takes the singleton public-revision row lock during that insert.
`src/lib/server/media.ts:168` instead takes `FOR UPDATE` on the photo before its
metadata update takes the revision lock. A historical grid restore can therefore
hold revision → wait for photo while a photo-details edit holds photo → waits for
revision. A grid photo different from any already locked cover is sufficient.

Reproduced in a new isolated local schema using the exact migration 0029 SQL,
minimal fixture tables, and the same two SQL operation orders. PostgreSQL returned
`40P01` for the grid operation; the photo metadata operation completed. Both
transactions were then rolled back and only that disposable schema was removed.
No production data or original photo was read or changed. This proves the SQL
lock inversion, not a production incident or a complete HTTP/UI reproduction.

Impact: a concurrent restore/save can fail with a generic server error. PostgreSQL
rolls back the failed transaction; no corruption was observed. Priority action:
use one documented lock order across grid/page/media writers, acquire required
media locks before the revision lock, and consider bounded retry for recognized
deadlocks. Preserve live revocation and transactional revision updates.

### 2. Medium — some public database endpoints bypass read throttles

The document Proxy limiter excludes `/api/`, except photo bytes. Public reads in
`src/app/api/pages/[id]/route.ts:16`, `src/app/api/page-grid/route.ts:6`, and
`src/app/api/pages/[id]/photo-grid/[block]/route.ts:23` perform live database work
without their own request limit. Their responses are private/no-store. The active
media firewall rule does not cover these JSON routes. A caller can repeatedly
read a published page or collection without hitting the existing document or
photo-byte counters, increasing function/database work and transfer.

Priority action: add conservative read limits before session/database work on
these public JSON routes, with bounded pagination/query inputs. Keep private
reads authorized and no-store. Application counters remain process-local; they
must not be presented as distributed protection or a billing cap. No load test
or abusive production traffic was generated to establish this coverage gap.

### 3. Medium — unrelated writes invalidate all public output

`db/migrations/0029-public-cache-revision.sql:18` covers all statement writes on
pages, settings, categories, navigation, administrator ordering, photo grids,
entries and media. `src/lib/server/public-cache.ts:39` uses that single revision
for every public render and shared navigation/category/facet read. Renaming a
library photo, starting an unused upload or editing a private draft therefore
changes every public cache key. Repeated uploads/autosaves can keep public pages
cold even when their visible content did not change; all writers also contend on
one row. The privacy behavior is intentionally conservative and still matters.

Priority action: separate shared navigation/category revisions from affected-page
content revisions and avoid invalidation for non-visible changes. Include
dependency handling for category listings, homepage selection and grids that
reference other pages. Keep live privacy checks before shared cache hits and
cover raw SQL changes as well as application writes. Do not remove the current
revocation gate merely to improve hit rate.

### 4. Operational follow-up — media WAF observes, but does not enforce

Readback of active firewall version 6 confirmed the media rule is valid and active
with a 2,400 reads/minute/IP fixed window, but its nested action is `log`. The
authentication rule also logs only. These rules do not block excess requests.
Existing warm-process application limits are active, with the limitations above.

Continue the staged rehearsal from ticket 177 before enabling blocking. The
earlier automatic approval review rejected preview fetching because its tool can
create a shareable link to the protected deployment. No such link was created,
no workaround was attempted, and this review did not change access or firewall
settings. Specific preview-sharing approval remains pending.

### Smaller refinements

- **Template draft recovery:** `src/components/template-editor.tsx:14` retains
  unsaved changes in component state and warns before leaving, but has no durable
  device recovery equivalent to Pages. A closed/crashed tab can lose unsaved
  template work. Reuse account-scoped recovery and clear it on sign-out. The
  warning and retry already exist; this is a durability improvement, not evidence
  of a successful save being lost.
- **Bound saves that stall:** the page, page-details and template save fetches
  have no explicit deadline. A request that never settles leaves Saving/busy
  active and blocks subsequent saves. Use a bounded deadline, retain the draft,
  and reconcile an uncertain server outcome before retrying. The photo upload
  transport already has bounded timeouts.
- **Filter feedback:** mobile auto-apply, clear and empty results worked. Results
  have no dedicated count/status announcement or inline pending indicator;
  navigation announces the generic Garden title. Add a compact live result
  summary and pending feedback while keeping the current 400ms/IME behavior.
- **Authentication tab titles:** live Sign In and Forgot Password both use only
  `Our Memory Garden`. Add route-specific metadata, consistent with administrator
  page titles. No need to change the working form layout.
- **Defense in depth:** sampled HTML has DENY framing and nosniff, but no
  site-wide CSP. The custom embed already has a strict CSP and opaque sandbox.
  A reviewed report-only CSP rollout is an optional hardening step; no XSS was
  demonstrated. Do not break editor-generated inline styles or embed previews.
- **Test precision:** `tests/runtime/media-gate.test.mjs:30` names a public
  revision outage but exercises authenticated bypass and missing configuration,
  not an actual failed anonymous live-revision read. Add that exact 503/no-store
  failure case when changing the cache gate. This is a coverage gap, not a
  reproduced authorization bypass or a request for a new deployment gate.
- **Maintenance:** the legacy pixel CSS and later Modern Garden overrides still
  coexist. Consolidate incrementally when touching a component; another broad
  redesign or a new animation system is unnecessary.

## Verification

- Live desktop and 390px mobile samples: Home, Garden, empty filtered Garden,
  clear filters, His Birthday 2024, Anniversary category, menu → destination,
  anonymous administrator redirect, Sign In and Forgot Password entry.
- Photo viewer: open, 100→150% zoom, sharper-photo loading, Escape dismissal and
  focus return. Photo swiper advanced 1→2, opened the grouped viewer at 2/6 and
  advanced to 3/6. No horizontal overflow on the sampled mobile event page.
- No browser errors/warnings were captured in those public checks. The production
  error/fatal-log query for the preceding hour returned no records. These are
  bounded observations, not an uptime or security guarantee.
- Anonymous HEAD: Home/Garden 200 with CDN HIT; page/media library APIs 401 with
  private/no-store; `/admin/pages` 307 to `/login`; original-photo URL 404 with
  private/no-store; direct internal public-cache URL 404.
- `npm audit --omit=dev --json`: zero reported production dependency advisories.
  This checks published dependency advisories, not application logic.
- 27 existing runtime checks passed: request bounds/rate counters, cache request
  classification and gates, account/sign-out, menu history, autoplay retry,
  viewer zoom/pinch/keyboard, collection error recovery, and public loading shell.
- Fresh TypeScript checks passed with `npx tsc --noEmit --incremental false` and
  a separate new build-info file. The first ordinary incremental invocation used
  stale local compiler data reporting an old `anonymous` metadata argument; that
  argument is absent from the current route wrapper. No deployed source error
  was established by that local cache artifact.

## Limits and delivery

Authenticated production editor, invitation and upload mutations were
source-reviewed, not exercised with live accounts. The concurrency check was
local SQL, not a physical-device/browser concurrency test. No new Lighthouse
score, heavy traffic test, exhaustive penetration test or full original-photo
scan was run. Existing authored content, typography and production behavior were
not changed. Temporary browser tabs, viewport overrides and local database helper
are cleaned up after review. Only this review record is committed and pushed;
there is no application deployment for an audit-only change.
