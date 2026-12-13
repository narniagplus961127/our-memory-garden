# Smoother Modern Garden typography

Type: task
Status: resolved

## Request

Use smoother, nicer fonts and review font size, line height and spacing across
public pages, administration and the visual editor at desktop/tablet/mobile sizes.

## Direction

Use DM Sans for readable body/interface text and Lora for softer garden titles.
Self-host small Latin subsets, retain native Chinese fallbacks and font swapping,
and apply the same font roles inside Puck's iframe. Refine default typography
without rewriting authored page content or reducing mobile form/touch usability.

## Delivery

DM Sans now supplies body/interface text and Lora supplies headings/brand text
through shared CSS, including Puck's separate iframe. Regular fonts total 74,720
bytes; italic faces load on demand. Files are self-hosted with versioned immutable
caching, swapping and regular-face preloads. Sources, hashes and licenses ship
with the files. Chinese retains native fallback coverage.

Body text remains 15 px / 1.65, heading line height is 1.25 with softer tracking,
and H1 defaults scale to 40 px (48 px within page content). Navigation uses 1.5.
Card title/skeleton reservations, explicit inline styles, mobile 16 px fields and
44 px controls are preserved. No database or firewall changes.

## Verification

- Production build and TypeScript passed.
- Nine existing account-menu, editor-frame and public-loading checks passed.
- Production-CSS local fixture at 1440, 820, 390 and 320 px: no horizontal
  overflow, 22 px / 1.3 mobile card titles, 16 px tablet/mobile fields, 44 px
  controls, and matching Lora heading metrics inside the iframe.
- Authored Georgia / 24 px / 1.8 line height retained its computed values.
- Browser asset inventory confirmed self-hosted regular and italic font use.

## Limitations

Responsive admin/editor checks used a local style fixture, not an authenticated
production editor session. Native Chinese glyph appearance depends on the device.

## Production delivery

PR #122 merged as `c5ce3c269d97b5365d95bee6edff7900d7e57395`.
Vercel deployment `dpl_JAUH9nxRDaKtVArQMgwkZ6qSYWmg` is READY at the canonical
website. Both regular fonts returned 200 / font/woff2, matched their local hashes,
and received `public, max-age=31536000, immutable`; homepage HTML preloads both.
Live Home/menu and mobile Garden checked: correct font families, no horizontal
overflow, 16 px filter fields, working menu navigation and no console warnings or
errors. No authenticated production admin/editor visual session was performed.
