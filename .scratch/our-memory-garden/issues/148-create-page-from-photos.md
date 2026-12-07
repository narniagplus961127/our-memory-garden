# Create a private page from selected library photos

Status: resolved
Type: task

## Scope

- Add Create page to the Media Library's selected-photo toolbar, including newly uploaded ready photos.
- Choose a saved template or built-in Memory page, title, optional date/categories, selected banner/cover photo and target Photo Grid/Photo Swiper (or append one).
- Fill the banner, first main heading, linked page-date text and chosen collection in selection order; retain other template content/settings. Missing banner/heading/date are added as needed.
- Create privately and atomically, validate photo availability/category ancestry/template version, support safe retry, then open the editor.
- No batch event generation, AI photo selection, billing change or deployment gate. Preserve existing pages/templates/uploads. Commit, push and deploy after focused validation.

## Implementation

- Media Library's floating selection toolbar now offers Create page. The popup takes a title, optional event date/categories, saved template or Memory page, selected banner/cover, and target Photo Grid/Photo Swiper. Selection order is retained across loaded/filter views; existing upload flows are unchanged.
- Memory pages use editable transparent sections: full-width banner then centered title, linked page date and the chosen photo collection. Saved templates are copied with fresh block IDs and photo placeholders; their rich heading formatting, collection settings and other content are retained. Missing banner, heading or linked date are added as needed.
- The admin-only endpoint reads lightweight collection summaries for template choices, checks source versions, ready photos and category ancestry, then creates everything in one transaction. A normalized request UUID and transaction lock make simultaneous/repeated submissions return the same page. The page is private, and opens in the editor. No migration or storage-object reads are required for creation.
- Form choices reload on request without discarding the entered title/date/banner. Busy controls prevent repeat submission, and errors preserve the selection. The modal has two columns on desktop, a scrollable body on mobile, fixed actions, thumbnail preview and keyboard focus return.

## Verification

- Focused service scenario passed: 1,001 distinct photos in order, paginated collection reads, private access, category ancestors, unchanged saved template, selective Photo Swiper fill, retained rich heading/date formatting, unavailable/stale/invalid inputs, simultaneous retries and case-normalized request IDs.
- Desktop, 390px and 320px browser checks passed. At 320px, dialog content and scroll width both measured 285px; actions remain visible and Escape returns focus to Create page. Created local Memory page shows the banner/title/linked date/Photo Swiper and allows adding more blocks to its sections.
- Synthetic local fixtures exercise metadata only; their cleanup checks the detached batch once and uses a transaction-local replication setting on the explicitly guarded local test database. Initial slow cleanup runs were stopped and their detached fixtures removed before the successful final run. Production data was not used for these checks.
- TypeScript checks, full format check, whitespace check and the production build passed. No automated deployment gate was added.

## Limits

- Create page accepts up to 5,000 selected photos at once. Existing Photo Grid/Photo Swiper editing limits and saved pages are unchanged.
- Photos follow selection order, not automatic EXIF/date sorting. Other template photo placeholders are intentionally left empty. No automatic photo selection, event grouping or remembered preferences are included.

## Delivery

- Source commit `33f52836ba5708d3ccab7c354ac71fcb8c98d800`; PR 92 merged as `8f17eb4283a43681d401550849cb6810ca6538f8`.
- Vercel deployment `dpl_66b5rE9MXs1xfKq1264ZQ21bNjov` is READY on the canonical domain with that exact main commit. The live Media Library redirects anonymous visitors to login, and the new API returns the sign-in-required response. Authenticated creation was verified locally; no production draft or account/content changes were made during live verification.
- Local preview pages and synthetic metadata fixtures were removed, local services stopped and browser viewport overrides reset. The original local cleanup attempts were superseded by the successful final 36.8-second service scenario.
