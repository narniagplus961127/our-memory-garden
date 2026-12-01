# Find administrator sign-in from the website

Status: resolved
Type: task

## Request

An administrator on Android cannot discover the sign-in page without typing a URL because the floating garden tools are correctly hidden while signed out.

## Acceptance

- The public website menu offers an Administrator sign in link while signed out and Garden dashboard while signed in.
- The menu remains available when no navigation items have been configured.
- Keep administrator-only floating controls and access restrictions unchanged.
- Fit the garden theme with a touch-friendly entry, preserve menu history and verify on mobile.

## Verification

- TypeScript, scoped formatting and diff checks passed.
- Local browser at 390px: signed-in menu shows Garden dashboard and opens the dashboard. After signing out, the homepage offers Administrator sign in and opens the login form. Back returns to the homepage with the menu closed.
- Sign-in entry is visible in the viewport with a 44px touch target, readable forest-green text and no horizontal overflow. No browser errors.
- No authentication or administrator permissions changed. Public menu renders even with an empty navigation list.

## Delivery

- Production build passed. PR #83 merged as `5532557337f0d81ae1ae0f8c8017e30f522b9834`.
- Deployment `dpl_7M7ERgYyry1K5uz5vVV4Yej4HoTE` is READY on the canonical website.
- Verified live at 390px while signed out: Administrator sign in is visible beneath the page links and opens the functional login form. No browser errors.
