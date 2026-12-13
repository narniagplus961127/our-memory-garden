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

## Production delivery

PR #124 merged as `8f3494def5a2b1cbc90d3093bacd558bc3f4675c`.
Deployment `dpl_BiT58yagu8VR93ywcEDB5r8Fri8H` is READY. Live canonical Garden
confirmed Lora / weight 400 headings, DM Sans body text and the restored Lora
preload. Temporary verification tab closed.
