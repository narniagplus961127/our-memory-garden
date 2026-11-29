# 130 — Apply the overall design review improvements

Status: resolved

Apply all seven approved review findings: full-width photo viewer chrome, compact media upload/help, smaller mobile editor preview gap, earlier homepage memories, authenticated-only garden tools, more readable utility text, and a shorter desktop homepage banner. Preserve the pixel garden design and editing/upload behaviour. Verify desktop/mobile and deploy.

## Answer

- Removed the photo viewer body's reserved scrollbar gutter so header, stage and counter share the full width.
- Made the shared upload panel and keyboard-selection help native collapsible disclosures. Mobile upload/search spacing is smaller; upload labels and the shared background queue are preserved.
- Removed the unused 72px canvas margin and placed text-formatting controls alongside preview-device controls in the existing top row. Canvas position stays stable as formatting opens/closes.
- Used the existing server-resolved administrator flag to render garden shortcuts only for administrators; no extra session request.
- Increased public card dates to 16px and shared admin metadata/upload help to 15px, with larger editor visibility/save labels and mobile hints.
- Limited the desktop homepage banner to 62svh/600px on a sage frame. Mobile retains its existing image sizing.
- Updated production homepage `4a274c78-cc0f-4382-b720-7a63a6a81e36` with a version/content-checked write: moved Sweet Memories before the photo grid and set its hero fit to contain so the full photograph remains visible. All block IDs, photos, grid revisions and links are preserved. Homepage is now version 278; confirmed version 277 is retained in History. No schema changes.

## Verification

Desktop/mobile guest/admin shortcut and cross-navigation upload queue checks passed. Both editor formatting stability checks passed. One mobile shortcut run had a test-output collision with a parallel runner; its isolated rerun passed. Updated older anonymous-shortcut expectations to the new requirement. Manual mobile viewer geometry: dialog/header/counter all 390.4px wide. Media cards now start near y=609 instead of below y=828; editor preview starts 72px higher. Visually reviewed banner, media and editor screenshots. Prettier, production build and TypeScript passed. React review confirmed the server auth result is reused and native disclosures add no effects or requests.

The shorter desktop banner uses the existing contain setting and sage side areas on wide screens to preserve the whole photo. Homepage content order and image fit can be changed in the editor or restored through History.

## Live verification follow-up

The production check exposed Chrome's intrinsic sizing fallback for the saved contain image (`sizes=auto` without an explicit ratio), combined with its existing 36px contain padding. Corrected the homepage-only image sizing with no padding, a 4:3 mobile ratio and an explicit capped desktop height. This avoids changing other Image blocks. All other live checks confirmed the saved section order and absence of visitor tools.
