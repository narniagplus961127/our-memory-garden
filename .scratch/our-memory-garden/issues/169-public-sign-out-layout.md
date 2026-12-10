# Make public Sign Out a compact secondary action

Status: claimed
Type: task

## Request and correction

The public menu screenshot shows two stacked divider lines and a large heading-sized Sign Out, making the action feel detached.

- Keep the existing Dashboard bottom divider; remove Sign Out's duplicate separator.
- Use a compact centered utility action with a small logout icon, 16 px body text and 44 px minimum touch target.
- Keep modest separation, keyboard focus and the shared confirmation/upload safeguards.

## Validation and delivery

- Production build/TypeScript and both account/sign-out runtime checks pass. Changed files are formatted; whitespace checks pass.
- Real signed-in local menu reviewed at 1366 and 390 px: compact 16 px body text, logout icon, 44 px touch height, 16 px gap and no duplicate top border. No horizontal overflow.
- Clicking Sign Out still opens the shared confirmation; Cancel returns focus to Sign Out and preserves the local session.
- Local preview and database stopped. Publishing the correction next.
