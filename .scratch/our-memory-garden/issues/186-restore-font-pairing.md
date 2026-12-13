# Restore the previous font pairing

Type: task
Status: resolved

## Request

Revert the all-sans-serif change and restore the immediately preceding design:
Lora headings/brand with DM Sans body text and controls.

## Delivery

Restore the theme stylesheet, root layout font preload and typography documentation
from the previously deployed PR #122 state. Preserve the issue history and content.

The stylesheet and layout match commit `c5ce3c2` exactly: Lora heading fonts and
preload are restored along with the prior regular weights. Production build and
TypeScript passed; diff whitespace checks passed. No content or database changes.
