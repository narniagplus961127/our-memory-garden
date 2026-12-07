# Card drag reordering and matching wooden controls

Status: resolved
Type: task

## Scope

- Match the dashboard/sign-in action and menu/photo close tiles to the existing brown wooden signs.
- Remove separate reorder/grip buttons from Pages, Templates, Categories and Navigation; drag cards directly, preserving click-to-edit, action menus, saved order, partial page ordering and tree nesting.
- Preserve keyboard sorting and allow touch scrolling with press-and-hold drag activation. Keep photo-grid handle behaviour and visual-editor controls unchanged.
- Verify focused gesture regressions, local desktop/mobile behaviour, build and automatic production deployment. Do not rearrange production data for testing.

## Answer

- Dashboard/sign-in now uses the same brown wooden artwork, width and typography as the other menu signs. Menu and photo-viewer close tiles use that artwork too; responsive spacing from ticket 154 stays intact.
- Pages, Templates, Categories and Navigation now drag from their cards, with no separate six-dot buttons. Main links still edit on an ordinary click; the three-dot actions remain independent. Pages retain the existing Manual order requirement and filtered-list protections.
- Mouse dragging activates after 6px. Touch uses a 280ms hold; moving before the hold allows normal scrolling. Keyboard sorting remains available by focusing the card and using Space, arrows and Enter/Escape. Category/menu nesting, cycle rejection, save conflicts and partial ordering use the existing logic and APIs.
- Kept the legacy handle API for Photo Grid's editor arrangement so its existing gestures remain compatible.

## Verification

- Five focused runtime checks passed: click/action independence, pointer reorder and click suppression, keyboard sorting/cancel, touch scroll versus hold-drag, tree nesting/cycle rejection, and legacy Photo Grid pointer/keyboard compatibility.
- Ten organization, navigation and paginated-order service checks passed against disposable local PostgreSQL/S3 fixtures.
- Local Chrome: moved His Birthday to the top with keyboard sorting, refreshed and confirmed saved order; dragged its card back to the bottom, refreshed and confirmed saved order. Its three-dot menu opened independently and an ordinary label click opened its editor.
- Visual review at desktop and 320px confirmed the matching brown dashboard sign and filled close tile, with wrapping labels remaining inside the narrow signs. Close returned to the page. Local navigation fixture restored afterward.
- Production build (including TypeScript), repository formatting and diff checks passed. Existing browser test locators were updated for cards, but the Playwright suite was not run. Physical Android touch behaviour was not measured; touch sensor behaviour is covered by runtime checks.
- No production ordering/content/media/privacy changes or new deployment gates.
