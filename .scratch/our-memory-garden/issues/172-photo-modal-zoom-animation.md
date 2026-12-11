# Smooth photo modal zoom

Status: resolved
Type: task

## Request

Add a subtle zoom entrance to photos in the shared photo modal, and smooth discrete zoom/reset actions. Keep direct pan/pinch gestures responsive and respect reduced motion.

## Validation and delivery

- Loaded photos enter with a 240 ms 97%→100% scale/fade. Zoom buttons, double-click and reset use a 220 ms transform transition.
- Direct pointer gestures disable transform transitions until all pointers release or capture is lost. Reduced-motion users receive neither animation nor transition.
- Production build/TypeScript and three photo collection/swiper runtime checks pass. Formatting and whitespace checks pass. The initial sandbox build could not create a Turbopack junction; the authorized build outside that restriction passed.
- Browser verification at desktop and 390 px: entrance rule applied after image load, 150% zoom/reset, previous/next navigation and panning work. Panning moved the photo and released the interaction state correctly; no overflow or console errors. Local preview/storage/database stopped.
- Delivered in PR #115, implementation `4280c89694630d53933e4e25586a73e90b00a5d2`, merge `520a27eec748caf8d7db8119285a00c4b490687d`.
- Vercel production deployment `dpl_3MGSiJSRLDkdm2uN9FZH2YUgvf2V` is READY on the canonical domain. Live homepage photo viewer confirms `garden-photo-reveal`, a 0.22 s transform transition and working 150% zoom.
