# Refine the garden menu signs and dashboard plaque

Status: resolved
Type: task

## Scope

Apply the approved menu refinements: softer honey-brown wood with finer edges/grain; tighter sprout/title grouping and a small divider; pixel metal hanging links; lifted signs with a hover arrow; an active leaf marker; dark-green close control; and a compact dark-green dashboard/sign-in plaque with white icon/text, subtle pixel shadow and 28px separation. Retain the full-screen scrollable layout, smaller child signs, keyboard support and reduced-motion behaviour.

## Answer

- Added a dedicated lightweight, versioned SVG for softer wood, finer borders and subdued grain. Existing wooden surfaces elsewhere retain their current artwork. Menu hanging connectors now have small metal-link cutouts.
- Tightened the sprout/title grouping, added a subtle pixel divider, and retained the current-page leaf. Leaf links reveal a right arrow on hover/keyboard focus; parent links retain their separate disclosure arrow and existing click behaviour.
- Dashboard/sign-in now uses a 44px dark-green plaque with white icon/text, thin border and pixel shadow, centred 28px below the signs. Its fine-pointer hover lift is 2px; sign lift remains 3px. Close uses the same green palette with a visible focus outline.
- All added motion is limited to the existing no-reduced-motion media query. Decoration is hidden from assistive technology. No new client state, page content, navigation data migration, dependency or billing service.

## Verification

- Desktop and 390px screenshots reviewed with four signs and two expanded children. Child signs remain smaller. At 320px labels wrap and the full-screen body scrolls without horizontal overflow.
- A local 13-root-item stress fixture, including a long Chinese/English label, measured 1391px of content in a 700px scroller. Keyboard navigation reached the bottom account link at y602–646. Local navigation fixture restored after review.
- Current-page marker measured 14px; account height 44px; green controls computed as rgb(53,86,65) with white account text. Navigation to Garden closed the menu successfully.
- Both existing menu-history listener-order regressions passed. Production build with TypeScript and formatting/diff checks passed. No test gate was added.
- Live keyboard focus confirmed the leaf link's arrow opacity is 1 and its visible focus outline is retained. The deployed account plaque is 44px high, white on rgb(53,86,65), with 28px separation.

## Delivery

- Implementation `78be4a6c616f60f7c0a56612db1729d8addf2afa` pushed on `codex/refine-menu-signs-plaque`. [PR 97](https://github.com/narniagplus961127/our-memory-garden/pull/97) merged as `555608aa3d79163873d0f5aa19e7d8a8c3b895f4`.
- Production deployment `dpl_E6XCaV8SCWy1MCkxBvDazUdP7MHQ` is READY for that merge commit with the canonical alias attached and no alias error.
- Live menu screenshot verified the softer asset, hanging links, title/divider, green close control, active leaf, focus arrow and dashboard plaque. Clicking Garden dashboard closed the menu and loaded `/admin` with its dashboard heading.
- Local fixture restored, viewport reset and temporary browser tabs closed. Local PostgreSQL shut down cleanly; disposable S3 helper stopped. Delivery note pushed on the working branch without a second production deployment.
