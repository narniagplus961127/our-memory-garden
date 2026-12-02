# Public and admin loading skeletons

Status: resolved
Type: task

## Scope

- Add reusable garden-themed skeletons for public pages, collections, admin lists, forms, media and editors.
- Use streaming fallbacks and existing client loading flags. Preserve loaded content during refreshes, authentication/visibility checks, saved content, upload queues and existing errors/retry actions.
- Keep skeletons non-interactive, announce loading once, respect reduced motion and avoid new data requests or artificial delays.
- Verify public/admin layouts on mobile and desktop, loading-to-content/error transitions and existing access/redirect behavior. Commit, push and deploy under the standing delivery authorization.

## Known limitations

- Access and visibility checks must finish before streaming protected content. Fast or cached navigation may finish without displaying a skeleton.

## Implementation and verification

- Shared CSS-only skeletons match public pages, collection cards, admin lists, forms, Media Library and the visual editor. A single status message is accessible while decorative placeholders are hidden; pulsing stops for reduced-motion preferences. No placeholder is a link or control.
- Admin route fallbacks stay inside the authorized shared shell, preserving sidebar navigation. Page/template editor and History routes use separate layouts. Public streaming boundaries are placed after page/category visibility checks so missing/private content and stable redirect URLs keep their original HTTP behavior.
- The Media Library and reusable photo picker, Photo Grid arrangements, Photo Grid/Photo Swiper initial collections, editor Page Grid, music/storage/usage settings and invitation check use existing loading state. Already loaded media/settings remain visible while refreshing, and errors retain their existing retry actions.
- Local slow-network browser checks covered desktop and 390px mobile Media Library/settings placeholders, no horizontal overflow, no interactive placeholder descendants, and replacement by actual media/settings. The settings controls re-enable after loading. Normal local media navigation completed with photo cards and no browser console errors.
- Five category/privacy service regressions passed. The focused loading service check passes after selecting its fixture page through the existing search filter; it verifies fallback plus final content, private 404s without title leakage, admin/login redirects and missing-category 404s. Eleven music/menu/Photo Swiper runtime regressions, typecheck, formatting and the production build pass.
- No schema, media, upload queue, CI or automatic deployment-check changes.

## Answer

- Delivered in [PR #89](https://github.com/narniagplus961127/our-memory-garden/pull/89), source `6badaa0234c9576a4670567b617da8fd4573541c`, merge `05b1fbbaaea79ec3f121fa057be3d22035de93bc`.
- Production deployment `dpl_7y9AxNG89mbow2GEpENo2SNEgtzo` is READY, matches that merge and is assigned to `our-memory-garden.vercel.app`.
- Live browser verification confirmed Garden rendered all 14 cards with no visible loading status or horizontal overflow, and signed-out `/admin/pages` redirected to the working sign-in form. No browser console errors were observed.
- Temporary local preview and database services were stopped after verification. The loading UI makes no additional database or image requests.
