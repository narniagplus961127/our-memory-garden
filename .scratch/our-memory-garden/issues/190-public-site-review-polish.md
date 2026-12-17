# 190 — Public site review follow-up

Type: task
Status: resolved

- Wrote alternative text for the homepage banner and six homepage gallery photos. The versioned edit retains their earlier descriptions in History and keeps existing photos, order, and captions.
- Disabled speculative homepage fetching from the brand link. A production trace on Garden showed the link prefetching the home route and requesting its 1280 px hero. The preload still runs when a visitor opens the homepage.
- Added the configured storage origin to the public report-only media policy. The admin policy uses the same origin calculation.
