Status: resolved

# Photo descriptions and Garden loading review

Photo Grid and Photo Swiper share a **Needs description** filter. Selecting a filtered thumbnail opens its details with a larger preview, and **Save and next** advances to the next loaded photo needing a description. Continue through larger collections with **Show more photos**. Reordering stays available in the full list so hidden photos cannot affect drop positions. Failed saves retain the draft and the next-photo intent for retry.

## Garden loading sample

On 27 December 2026, 24 fresh Chrome contexts sampled the live Garden page at 390 and 1440 px, emulating a 2x screen density on the phone. In 23 document cache hits, the page body finished in 160–386 ms and the first cover finished in 304–819 ms. The first cover request followed the document body by 8–41 ms. All 12 samples in the second run reported a CDN hit on the actual cover GET. The selected cover transferred about 35 KB on the 2x phone and 16 KB on desktop.

The one stale document response took about 2.0 seconds to finish. The cover request started 13 ms later and took another 1.8 seconds to receive its first byte. Both response stages contributed to the slow run. These samples cover one browser location and an anonymous listing. They do not separate connection, proxy, cache revalidation and storage time. Keep the existing cover priority and responsive variants.

The older end-to-end Photo Grid test still expects a reveal animation on the first visible photo. The current reveal logic deliberately skips photos already visible on arrival. Use the dedicated description test to verify this ticket independently of that visual assertion.
