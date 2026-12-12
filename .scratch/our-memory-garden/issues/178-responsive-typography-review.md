# Overall review and smaller responsive typography

Status: resolved
Type: task

## Request

Review the live website and recent delivery changes, and slightly reduce overall
font sizes across desktop, tablet and mobile, including administration.

## Implementation

- Default body copy 16→15px. Shared heading, card, menu, brand and admin list sizes
  reduced approximately 5–8%; smaller metadata/labels remain readable.
- Root rem remains 16px, preserving spacing, icon geometry and 44px controls.
  Form fields remain 16px below 1024px. Explicit editor-authored text sizes are
  preserved and no page content is rewritten.
- Remove the mobile-only 32px card skeleton title height; placeholders now follow
  the same responsive two-line title metric as the cards.

## Review and validation

- Compiled-CSS layout fixture checked at desktop, 820px tablet and 390px mobile:
  body 15px, card titles 24/24/22px, form fields 15/16/16px, controls remain 44px,
  and no horizontal overflow. Root rem remains 16px. The fixture is temporary;
  authenticated production administration is source-reviewed only.
- Production build/TypeScript, nine existing menu/loading runtime checks,
  formatting and whitespace checks pass. No new animation, asset, JavaScript
  observer or dependency is added.
- Production error/fatal-log query for the preceding hour returned no logs. This
  is a limited operational check, not proof of an error-free or fully secure site.
- Remaining medium concern: the shared public revision covers all page/media
  writes, so bulk uploads and unrelated edits invalidate other public pages and
  serialize revision writes. Granular revisions are a future improvement if
  editing/traffic grows; no privacy gate is weakened in this typography change.
- Distributed media WAF remains valid/log-only as recorded in ticket 177.
  Current per-instance request limits are not a spending cap. The earlier
  protected-preview share-link approval is still pending; this review does not
  authorize it or change the firewall.
- No new critical functional issue is established by this scoped review; private
  administrator workflows were not exercised using production credentials.
