# Photo viewer loading and natural zoom controls

Status: resolved
Type: task

## Request

Keep the current preview visible while the sharper image loads, zoom around the mouse/touch interaction point, add +/−/0 shortcuts, and show subtle photo/navigation loading feedback. Include mouse-wheel and touch pinch zoom without affecting scrolling outside the photo.

## Validation and delivery

- Added a retained preview and separate sharp-image layer, requested only after zoom. Sharper-image failures keep the preview usable with an explicit retry.
- Added scoped wheel zoom, pointer-centred double-click and anchored touch pinch, bounded to 100–400%, plus +/−/0 dialog shortcuts. Modifier shortcuts and editable fields are ignored. Native gesture tracking stays immediate.
- Added status feedback for initial, sharper-image and next-photo loads. Motion respects reduced-motion preferences; wheel/key listeners are removed on unmount.
- Final production build/TypeScript, six runtime checks, formatting and whitespace checks pass. Runtime checks cover delayed/failed/retried detail, no unrequested sharp preload, fixed/moving anchors, wheel scope, shortcuts and touch pinch/swipe.
- Browser checks at desktop and 390 px confirm a visible preview under a pending sharper image, working +/0, native mouse wheel (122% result), no zoom over the header, navigation resetting zoom, no overflow and no console errors. Touch anchoring was exercised by runtime pointer events; no physical-phone pinch was claimed.
- Existing browser assertions were updated to distinguish preview and sharp layers; the full browser suite was not run. Local preview, storage and database stopped.
- Delivered in PR #116, implementation `189086d9995e7b06abf9881e32ebe002f15afa99`, production merge `2baaa1554f80c5add55e2fdd752c72f54941e7b0`.
- Vercel production deployment `dpl_BiuKamq5RbJmg5GsqnDsxwfpNKx4` is READY on the canonical domain. Live homepage viewer confirms + → 150%, retained visible preview, separate sharp layer and loading feedback.
