# 191 — Admin overview, filters and settings

Type: task
Status: resolved

- Shortened the Overview welcome panel and added shortcuts for page creation, the Media Library, and Templates. Recent pages show their edit timestamps in Malaysia time.
- Added server-side visibility filters to Pages. Search, sort, visibility, and pagination are serialized in the editor link and restored by its Pages link. Manual ordering remains available on the unfiltered list.
- Added a private warning-count view to the usage endpoint. It reads one aggregate without requesting report history or deleting records. The detailed Usage screen continues to use the existing report.
- Grouped Settings into Website, Resources, and Account, with two columns on desktop and one on mobile.
