Status: resolved

# Page cover delivery

- Prioritize the first available cover on the Garden and category listings. Defer other public card photos to within 180 px of the viewport or keyboard focus, preserving geometry and browser-native loading with JavaScript disabled.
- Render public Page Grid cards directly from server-resolved data. The editor keeps its existing Page Grid component.
- Store legacy crops for a bounded batch of active Home and Garden covers using their existing optimized copies. Production tablet and desktop sampling found 23 CDN misses across 35 cover requests, while all nine mobile requests were cache hits. Those counts describe the sampled visits.
- Migration 0031 adds a marker for the exact display key whose legacy crops were stored. On-demand fallback and current visibility checks remain in use. Older deployments can still serve covers but do not clean up legacy crops if they process a deletion during a rollback.
