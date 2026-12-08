# Review public and administrator website behavior

Status: resolved
Type: task

## Scope

- Review public Home/Garden/category/event/menu/photo/login/not-found flows and local administrator overview, lists, media, settings and editor.
- Check mobile overflow, accessible controls, loading/recovery, direct links and recent performance/animation changes.
- Fix concrete findings without changing saved pages, media permissions, billing, uploads or theme. Record checks, limitations and deployment.

## Findings and changes

- Public page cards and administrator View actions used `/p/:id`, adding an avoidable redirect before the canonical `/garden/:slug` destination. Use the known valid slug directly, retain the homepage root and legacy fallback, and leave stable saved links intact.
- The mobile administrator menu stayed open on Escape and its summary lacked explicit button state in the accessibility tree. Extract its dismissal behavior: Escape restores toggle focus, outside presses and links close it, and route changes reset it. Preserve native details navigation and existing scrollable layout.

## Review and evidence

- Read-only production review: Home, Garden, category/event pages, full-screen menu, photo viewer and login access at desktop and 390px. No horizontal overflow or captured browser errors in the reviewed flows.
- Local fixture review: administrator overview, Pages, Templates, Categories, Media, Navigation, Settings, new-page form and editor, including long titles, page actions, media Shift selection/floating actions and details dialog. No saved production data changed.
- Reproduced mobile menu Escape failure before the change; verified the fixed button state, Escape focus return and link dismissal in the browser. Runtime coverage also checks outside press and pathname dismissal.
- 49 runtime checks pass, including navigation/history, public rendering/loading, image authorization failure, drag behavior, upload state, bounded caches/ranges and rate-limit behavior. Typecheck passes.
- Local HTTP checks: three canonical card destinations return 200 directly; missing and private canonical/legacy destinations return 404 without photo preload. A stale development module graph initially failed to resolve the newly added helper; restarting the local preview cleared it and all HTTP checks passed.
- Existing browser assertions now check canonical links and preserve checks for absent private/home/trashed cards. The full browser test suite was not rerun; UI interactions were checked through the supported browser controls.

## Limits

- Administrator behavior was reviewed against isolated local fixtures. Production changes were read-only.
- This is a focused regression and layout review, not a penetration test or a guarantee that every saved content variation is covered.
- Keep pixel fonts and existing photo assets; this ticket adds no media regeneration, content migrations, paid services or deployment gates.

## Delivery

- Production build passes, including TypeScript and route generation; changed-file formatting and `git diff --check` pass.
- Implementation `0616fc26106d626cdb2da4f8ea7409ad92ad5f47`, merged in PR [108](https://github.com/narniagplus961127/our-memory-garden/pull/108); production merge `971eaa1b65d91d10296ceb7ffc6b5abd0bdea9cb`.
- Vercel deployment `dpl_BGZ6PVs4jynaSAcLbQNWRxCYNem6` is READY for that exact merge SHA with `our-memory-garden.vercel.app` assigned.
- Live Garden cards expose canonical `/garden/...` links. Clicking Anniversary #02 reaches its canonical address; the completed page renders its headings, photo swipers and grid with no captured browser errors. Local preview/storage/database helpers were stopped after verification.
