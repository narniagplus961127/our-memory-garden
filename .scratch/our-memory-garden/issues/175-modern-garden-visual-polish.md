# Modern Garden visual polish

Status: resolved
Type: task

## Request

Apply the approved banner proportions, aligned card copy/larger dates, consistent section spacing, active navigation treatment and grouped translucent photo zoom toolbar. Preserve saved focal points, mobile photo layout, authored spacing and existing interactions.

## Validation and delivery

- Full-width cover images use 16:9 only in image containers at least 1000 px wide. Saved height ceilings and focal points remain unchanged; narrow/contain/mobile images retain their framing. An initial hard viewport height cap was discarded after the actual photo showed an overly tight crop.
- Cards reserve two title lines and align 14 px dates. Loading card/cover placeholders follow the responsive title and banner dimensions. Default copy/banner/section gaps are standardised without overriding inline authored spacing.
- Menu destinations in the current path section and ancestors of exact nested destinations receive sage highlighting. Exact `aria-current` semantics remain distinct.
- Photo zoom actions share a translucent 58 px toolbar, with 44 px buttons and reserved image clearance. Existing zoom, wheel, touch, keyboard and reduced-motion behavior remains unchanged.
- Local visual fixture reviewed with the actual public banner photo, short/long/bilingual card titles and current styles at 1280 and 390 px. Desktop banner reduced from about 843 to 711 px at the same width with both faces visible; saved 50%/30% focal point retained. Card dates align; mobile framing remains 3:2. Toolbar clearance is about 24 px desktop and 12 px mobile, with no horizontal overflow.
- Production build/TypeScript, 15 focused runtime checks, formatting and whitespace checks pass. Local fixture stopped and removed.
- Delivered in PR #117, implementation `86b9b793e5da7460572b034322b2c2720d77c02d`, merge `75017049ae7c1325303b7e8609c913281e8ce72f`. Vercel deployment `dpl_F5WNBQx7EKm6nTPEM23JnB3GeNPz` is READY on the canonical domain.
- Live checks confirm a 711 px 16:9 homepage banner with the original 50%/30% focal point, aligned 14 px card dates, sage exact-current navigation and enclosing-section highlighting without false `aria-current`. Actual desktop/mobile zoom controls still work at 150%; toolbar clearance is about 24/12 px with all buttons 44 px tall. No horizontal overflow or console errors.
