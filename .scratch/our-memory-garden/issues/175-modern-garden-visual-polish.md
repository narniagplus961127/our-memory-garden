# Modern Garden visual polish

Status: claimed
Type: task

## Request

Apply the approved banner proportions, aligned card copy/larger dates, consistent section spacing, active navigation treatment and grouped translucent photo zoom toolbar. Preserve saved focal points, mobile photo layout, authored spacing and existing interactions.

## Validation and delivery

- Full-width cover images use 16:9 only in image containers at least 1000 px wide. Saved height ceilings and focal points remain unchanged; narrow/contain/mobile images retain their framing. An initial hard viewport height cap was discarded after the actual photo showed an overly tight crop.
- Cards reserve two title lines and align 14 px dates. Loading card/cover placeholders follow the responsive title and banner dimensions. Default copy/banner/section gaps are standardised without overriding inline authored spacing.
- Menu destinations in the current path section and ancestors of exact nested destinations receive sage highlighting. Exact `aria-current` semantics remain distinct.
- Photo zoom actions share a translucent 58 px toolbar, with 44 px buttons and reserved image clearance. Existing zoom, wheel, touch, keyboard and reduced-motion behavior remains unchanged.
- Local visual fixture reviewed with the actual public banner photo, short/long/bilingual card titles and current styles at 1280 and 390 px. Desktop banner reduced from about 843 to 711 px at the same width with both faces visible; saved 50%/30% focal point retained. Card dates align; mobile framing remains 3:2. Toolbar clearance is about 24 px desktop and 12 px mobile, with no horizontal overflow.
- Production build/TypeScript, 15 focused runtime checks, formatting and whitespace checks pass. Local fixture stopped. Production release pending.
