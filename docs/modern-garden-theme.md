# Modern Garden

Approved on 10 December 2026. Replaces the pixel garden theme across public pages, administration, editor previews and shared controls.

## Design

Warm cream `#faf9f3`, white surfaces, pale sage `#e8ede3`, forest green `#304c40`, and muted green text. Thin borders and soft shadows frame photos; no wooden boards, torn paper, pins, fence or repeating pot artwork. A restrained botanical line drawing appears at an outer corner without reserving content space.

Headings H1–H6 use Georgia and native Chinese serif fallbacks across public, account and admin pages. Body text, controls and the editor interface use the same native sans-serif stack with Chinese coverage; Puck's font token follows the shared body font. These system stacks require no font downloads, external connections or font initialization. Existing explicitly authored fonts, colours and spacing retain precedence. The root stylesheet supplies the same variables inside the editor iframe.

The full-screen menu retains scrolling, nested navigation, keyboard dismissal, focus trapping and account actions. Photo Grid retains its measured masonry layout; the 4 px mount is included in the tile measurements. Photo Swiper, image zoom, counters, uploads and library selection retain their existing settings and behavior. The six-part counter remains three columns and two rows.

Cards, administration lists, dialogs and form controls use shared rounded corners and forest/sage states. Existing minimum touch targets and focus indicators remain available. Hover lifts apply only to fine pointers with reduced motion disabled. No route transition animation is added.

Full-width cover images in containers at least 1000 px wide use a 16:9 banner proportion, retaining saved height ceilings and desktop/mobile focal points. Narrow images, contain mode and mobile crops retain their existing framing. Cover skeletons follow the widescreen proportion. Page cards reserve two title lines, align dates and use 14 px metadata; their placeholders follow the same responsive title height. Default text/heading/section spacing uses a quieter shared rhythm while inline authored spacing takes precedence.

The menu highlights exact current links, enclosing path sections and ancestors of nested current links in sage. Enclosing sections do not claim `aria-current="page"`. Photo zoom actions share one translucent toolbar with 44 px minimum controls; its taller frame is included in the reserved image/action spacing. These refinements add no animation library, image fetch or layout-observing JavaScript.

Default typography was refined on 12 December 2026: body copy is 15 px, general
headings and menu text are approximately 5–8% smaller, and card titles are 24 px
on desktop/tablet and 22 px on mobile. Root rem remains 16 px so control sizes,
spacing and icons are not scaled down. Form fields remain 16 px below 1024 px.
Small metadata stays readable; explicitly authored editor sizes retain their
values. Mobile card skeletons now reserve the same two-line title height as the
finished cards.

## Motion and performance

Photo and block reveals share one IntersectionObserver per browser document. They begin just before entering the viewport, use opacity only and leave initial in-view content visible immediately. Keyboard focus reveals pending content immediately; switching to reduced motion clears pending fades. Observers and listeners are released after reveal or unmount.

Cards use a 240 ms eased lift; shadow changes are not interpolated every frame. The full-screen menu uses a short 220 ms fade/8 px shift and a 160 ms close instead of travelling across the viewport. Native scrolling, photo swiping and pinch/zoom remain unchanged. These effects respect reduced motion.

The live together timer clears its scheduled tick when the document is hidden and resumes from the current time without replaying missed ticks. This adds no polling, animation dependency or data request.

The photo viewer keeps its fitted preview visible beneath a sharper image, requested only after zooming. A small loading badge covers initial, sharper-image and next-photo waits; failed sharper images leave the preview usable and offer an explicit retry. Wheel zoom, double-click and touch pinch use a shared anchor calculation, bounded to 100–400%. The +/− and 0 shortcuts zoom/reset within the dialog; browser modifier shortcuts and editable fields are left alone. Wheel handling is non-passive only on the photo surface and is removed when the viewer closes. Direct pan/pinch avoids transition lag, while discrete controls and image detail fades respect reduced motion.

## Implementation

- Tokens: `src/lib/garden-colours.ts`.
- Theme: `src/app/modern-garden.css`, imported after structural `globals.css`.
- Logo source: `public/brand/seedlings.svg`. `npm run brand:build` generates all favicon/PNG formats.
- Legacy pixel assets/font files are not imported or requested by the active theme; they remain available for historical tooling.
