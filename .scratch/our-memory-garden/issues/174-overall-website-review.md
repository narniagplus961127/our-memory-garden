# Overall website review — 12 December 2026

Status: resolved
Type: research

## Scope

Review the live website and source for design, layout, usability, performance, privacy and security. This ticket records findings; it does not change application behavior or publish firewall settings.

## Answer

The checked public flows work and the Modern Garden presentation is consistent. No critical functional or authorization failure was reproduced in this review. The strongest next improvements are enforced authentication abuse protection and reducing anonymous page-render work safely.

### 1. High — authentication abuse rule monitors but does not enforce limits

The live Vercel active firewall configuration (version 3, enabled) has one custom rule, “Garden authentication abuse monitoring”. It matches POST `/api/auth/*` and POST `/api/invitations`, with action `log`. It does not impose distributed throttling. Selected managed CRS groups also use log actions; this finding does not imply the platform's default DDoS protection is absent.

`src/lib/server/request-rate-limit.ts:4` explicitly describes its counters as warm-process defense in depth. The limiter is a module-local Map (`:52`), so scaling or restarts do not share counts. Logging plus process-local counters is not an enforced project-wide request ceiling.

Next: review legitimate authentication volume and then apply a narrow enforced edge limit for sign-in, password recovery and invitation acceptance. Avoid blanket image limits that penalize large photo albums. No firewall rules were modified.

### 2. Medium — public pages do repeated server/database work

The live homepage returns `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`. Garden listing and event routes explicitly use `force-dynamic` (`src/app/(public)/garden/page.tsx:12`, `src/app/(public)/garden/[slug]/page.tsx:16`). Garden searches load cards plus fresh year/category facets (`src/lib/server/page-list.ts:36`, `:61`).

Next: separate cacheable anonymous public content from account/private rendering, with invalidation on page/category/visibility changes. Start with repeated public listing/facet work and measure before broadening. Do not cache administrator HTML or weaken live private-photo checks. This is an optimization opportunity, not a promise of a particular bill reduction. The current media gate deliberately queries live visibility before CDN hits, as documented in `docs/photo-delivery.md`.

### 3. Medium — no site-wide Content Security Policy

Live responses have `X-Frame-Options: DENY`; neither `Content-Security-Policy` nor its report-only variant is present. `next.config.ts:105` supplies other baseline headers but no CSP. The custom embed has its own restrictive policy and isolated sandbox; that is separate from a policy for the main application.

Next: introduce and validate a report-only main-site policy, including Next.js scripts/styles and photo/music sources, then enforce compatible directives. The absence of CSP is defense-in-depth work, not evidence of a reproduced XSS exploit.

### 4. Low — event pages lack an explicit return to their collection

The checked event page has a banner/title/date and photo sections, but no in-page Back to Garden or category breadcrumb. A visitor needs browser Back or the full menu. Category pages already have parent-category navigation.

Next: add a small return link near the event heading or at the end of the page, preserving full-width banners and authored content.

### 5. Low — desktop homepage banner dominates the first viewport

At 1280 × 720, the initial viewport is almost entirely the header and photo; the homepage title and together timer require scrolling. At 390 × 844, the event banner/title layout is balanced.

Next: consider a desktop banner height/aspect cap with a configurable focal point. Preserve full width and avoid cropping faces blindly. This is an optional design refinement, not a functional defect.

### 6. Low — account page browser titles are generic

The sign-in tab displays “Our Memory Garden”; `src/app/login/page.tsx` and `src/app/forgot-password/page.tsx` define no dedicated metadata title.

Next: add Admin Sign In, Reset Password and invitation-specific browser titles for easier tab identification.

### 7. Low — make filter updates more explicit

Garden search applies automatically and the empty result message works. The current filter form has no local pending indicator or result-count announcement, and the result/empty region is not a dedicated live status region.

Next: retain the filter controls while updating, show a small Filtering… state and announce the loaded result count/empty state. This helps slow connections and assistive technology without restoring an Apply button.

## Verification

- Live desktop and 390 px mobile checks: homepage, Garden listing, search/empty results, event page, category navigation, public menu and sign-in layout. No horizontal overflow or console errors observed in the reviewed flows.
- Mobile cards selected `/card-320` for about 318 px rendered width; homepage hero used responsive `/thumb-1280`, eager loading and high fetch priority. No active pixel-font asset was observed in these checks.
- Anonymous GET `/api/pages` and `/api/media` returned 401. `/admin` returned 307 to `/login`. No credentials were entered and no production data was changed.
- Fifteen focused runtime checks pass across request bounds/rate limits, media fail-closed behavior, public shell/loading, menu history and viewer controls. The server-only media gate check was run separately with `--conditions=react-server`; the initial mixed invocation lacked that required condition.
- Live firewall configuration was inspected read-only through the Vercel connector.

## Limits

Authenticated production admin/editor screens were source-reviewed, not opened with a production administrator session. No new Lighthouse score, full browser suite, dependency vulnerability audit, penetration test or traffic/load test is claimed. Code and platform findings are scoped to the inspected paths/configuration.

## Delivery

Review notes committed/pushed on `codex/website-review-dec12`; application and platform settings remain unchanged.
