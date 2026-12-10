# Consistent Modern Garden typography

Status: resolved
Type: task

## Request

Use consistent font families across all pages, including the administrator interface. Keep the Modern Garden heading/body system: serif headings and sans-serif body text and controls.

## Implementation

- Extend the shared heading stack to H5/H6.
- Bind the editor's separate Puck font token to the site's body font, including its inline editor scope.
- Preserve explicitly chosen fonts in authored page content and custom embeds.

## Validation and delivery

- Browser review confirms the shared body stack on administrator navigation and the editor Puck token; dashboard headings use the shared serif stack. No editor console errors.
- System font stacks add no downloaded fonts or external requests. Authored inline font choices remain unchanged.
- Final production build/TypeScript and formatting checks pass.
- Delivered with PR #114 and production merge `f57fc7e581da0ad2b4b0de50899635567b5f1aa0`; Vercel deployment `dpl_9PRfSqXZoyqWCVpEQ2B3UWongkWY` is READY. Live menu confirms shared serif heading and sans-serif account action stacks.
