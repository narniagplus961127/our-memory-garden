# 132 — Fill the homepage banner with the photo

Status: resolved

The desktop height cap constrains the contained homepage photo to the middle of a wide sage frame. Remove the cap and let the photo fill the page width at its existing 4:3 proportions, without stretching or cropping it. Keep the change scoped to the homepage banner.

## Answer

Removed the desktop 62svh/600px image-height cap and its sage frame. The homepage's first photo now has explicit full width, automatic height, no maximum height and its existing 4:3 ratio. This preserves the whole photograph without distortion and removes the empty side bands. Other Image blocks and saved page content are unchanged. The desktop banner is intentionally taller because its height now scales with its width.

## Verification

Formatting and the clean default production build passed, including TypeScript. A stale local compiler worker failed before the clean-cache build succeeded. Production responsive geometry is checked after deployment.
