# Reduce image, font and photo-interaction loading

Status: resolved
Type: task

## Scope

- Size listing thumbnails for their rendered area while preserving photo detail in viewers.
- Split the bundled pixel font into character subsets so only essential Latin is preloaded, preserving Chinese glyph coverage and licensing.
- Defer photo interaction code that is not needed on initial page load, preserving initial photo layout, keyboard access and editor behavior.
- Measure before/after, verify desktop/mobile rendering and photo interactions, then commit, push and deploy. No production content or media migration.

## Changes and evidence

- Listing cards and legacy Gallery thumbnails use fixed 4:3 previews at 320/480/640px with responsive selection and intrinsic dimensions. The 480px candidate avoids the former 320-to-640 jump. Existing optimized bytes are the source; originals are never read. Correctly sized inputs pass through without recompression. Small portraits and panoramas stay within both source dimensions.
- Previews share bounded per-process work/byte caches and the existing CDN gate, ETag and live permission checks. No object writes or bulk regeneration. HEAD validates access without forcing a crop. Cold crops cost CPU once per cache miss; cache hits and conditional requests avoid it. Derived-byte/cache/ETag version suffixes must change if crop semantics change later.
- Three existing public 640×480 thumbnail samples: 34,758 / 88,250 / 31,862 bytes became 16,094 / 40,578 / 13,806 at 480px (54–57% smaller), or 9,366 / 21,846 / 7,846 at 320px. Already correctly sized 640px inputs are unchanged, with measured pass-through of 2–8ms in this local sample. Savings depend on image shape and device pixel ratio; full-viewer resolution is preserved.
- Latin font preload fell from 694,824 to 4,012 bytes. The rest loads through Unicode-ranged, content-hashed local subsets. All 38,213 source characters, advance widths and vertical metrics verified with the pinned FontTools build/check script. Complete coverage includes future user-entered Chinese, not only current content. Source and licences retained, modified font renamed. Generation is a development-only step; deployment uses committed binaries.
- Photo grid and Photo Swiper use conditional lazy chunks while preserving server-rendered markup. Zoom remains lazy. Runtime rendering comparison ignores only React boundary comments/opaque ID prefixes, retaining markup and ID-association checks.
- Keep those lazy adapters in the public configuration only; editor adapters load directly. Putting the lazy boundary in shared renderers caused repeated development reloads during editor initialization. The separated configuration reaches Saved with bilingual pixel text in desktop/mobile canvas modes. Also fixed a pre-existing iframe-body race: observe the document root so late body insertion is safe. Its focused test reproduced the exact MutationObserver failure before the fix and passes afterward.
- Browser limitation: the in-app editor capture still reported one unattributed MutationObserver diagnostic during initial iframe setup, despite the ready Saved canvas and successful mobile preview; no app stack was captured. Chrome did not capture that error but development reloads prevented a complete equivalent run before the adapter separation. This is not recorded as a clean-console editor audit. Public viewer/menu runs had no captured errors.
- Desktop/mobile browser review: carousel next, 101-photo collection, lazy zoom, viewer next, normal grid and bilingual simplified/traditional Chinese text. No captured errors. A cold development compile initially displayed placeholders; the subsequent fully compiled preview completed normally.
- Production-mode comparison used the same read-only public homepage content. Initial HTML script references: 964,524 → 784,029 decoded bytes, 310,885 → 251,998 estimated gzip bytes. Browser-observed scripts (including the loaded lazy chunk, excluding unused compatibility code): 851,930 → 675,400 decoded, 271,258 → 214,376 estimated gzip (21% smaller). Browser-observed homepage font files total 694,824 → 10,440 bytes (98.5% smaller). This is an asset comparison, not a new Lighthouse score or a universal savings guarantee. An earlier local attempt used development-only auth and was rejected correctly; its error-page measurement was discarded.
- Cropped-preview service test verifies 320/480/640 dimensions, repeat bytes, conditional GET, HEAD, public-to-private revocation and administrator-only responses. Runtime crop test covers portraits, landscapes and small panoramas. No production content changes.

## Delivery

Final production build/TypeScript and all 53 runtime checks pass; the targeted crop/CDN service case passes. Font coverage, changed-file formatting and diff whitespace checks pass.

- Performance implementation `127adb5fb0c04c1c04c6ac62713f47761a846fe6`, merged with ticket 165 in [PR 109](https://github.com/narniagplus961127/our-memory-garden/pull/109). Production merge `c8c5e52b096569860258dc9e0bf5eec7e79db602`; Vercel `dpl_GQZMeYHmEkVyaQnDxGFXgStcTcfZ` is READY with the canonical alias assigned.
- Final live browser-observed scripts: 851,930 → 676,022 decoded bytes, estimated gzip 271,258 → 214,721 (20.8% smaller). Fonts remain 694,824 → 10,440 bytes. Initial HTML script references: 784,651 decoded / 252,343 estimated gzip. These include final public-only adapters and are asset measurements, not a Lighthouse score.
- Live card samples match the measured 480×360 byte sizes, repeated delivery reports CDN HIT, and conditional requests return 304. First sampled read included a 1,433ms cold start; subsequent sample first reads were 275/294ms. These timings include request/network/database startup and are not crop CPU benchmarks.
- Live homepage/menu shows `Admin Sign In`; event Photo Swiper advances to 2 of 3 and lazy viewer advances to 3 of 3 with no captured browser errors. Signed-in menu and logout were tested locally. Production content and account sessions were untouched; all owned preview/storage/database helpers stopped.
