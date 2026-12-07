# Match the dashboard menu item to the other signs

Status: resolved
Type: task

## Scope

- Render Garden dashboard / Administrator sign in as a regular final menu item, with the same wooden frame, typography, hover/focus behaviour, connector and 16px gap as the other root items.
- Remove the distinct account icon, extra gap and account-only styling. Keep destinations and access checks unchanged.
- Verify responsive layout and navigation, then commit, push and deploy automatically.

## Answer

- Garden dashboard / Administrator sign in is the final regular NavigationItem in the same root list. It inherits the identical frame, 16px gap and connector, font, padding, hover arrow, focus outline and animation.
- Removed the account-only icon, 28px margin, frame and hover overrides. The shared menu click handler still routes to /admin or /login, using the existing server-provided administrator flag. The entry remains available when there are no configured navigation links.
- Production build including TypeScript, changed-file formatting and diff checks passed. Both existing menu-history navigation checks passed. This is a presentation change; no production content or settings were changed.
