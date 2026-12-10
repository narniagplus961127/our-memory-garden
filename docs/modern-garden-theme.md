# Modern Garden

Approved on 10 December 2026. Replaces the pixel garden theme across public pages, administration, editor previews and shared controls.

## Design

Warm cream `#faf9f3`, white surfaces, pale sage `#e8ede3`, forest green `#304c40`, and muted green text. Thin borders and soft shadows frame photos; no wooden boards, torn paper, pins, fence or repeating pot artwork. A restrained botanical line drawing appears at an outer corner without reserving content space.

Headings use Georgia and native Chinese serif fallbacks. Body text and controls use native sans-serif families with Chinese coverage. These system stacks require no font downloads, external connections or font initialization. Existing explicitly authored fonts, colours and spacing retain precedence. The root stylesheet supplies the same variables inside the editor iframe.

The full-screen menu retains scrolling, nested navigation, keyboard dismissal, focus trapping and account actions. Photo Grid retains its measured masonry layout; the 4 px mount is included in the tile measurements. Photo Swiper, image zoom, counters, uploads and library selection retain their existing settings and behavior. The six-part counter remains three columns and two rows.

Cards, administration lists, dialogs and form controls use shared rounded corners and forest/sage states. Existing minimum touch targets and focus indicators remain available. Hover lifts apply only to fine pointers with reduced motion disabled. No route transition animation is added.

## Implementation

- Tokens: `src/lib/garden-colours.ts`.
- Theme: `src/app/modern-garden.css`, imported after structural `globals.css`.
- Logo source: `public/brand/seedlings.svg`. `npm run brand:build` generates all favicon/PNG formats.
- Legacy pixel assets/font files are not imported or requested by the active theme; they remain available for historical tooling.
