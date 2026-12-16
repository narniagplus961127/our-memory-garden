# Review and repair site reliability

Type: task
Status: resolved

Review live public navigation, media delivery and recent changes to upload persistence and admin styles. Repair reproducible problems and retain focused regression coverage.

## Answer

- Expired uploads with the new card previews use their exact ID-derived display key in the staging cleanup guard. Cleanup removes previews from partially completed uploads and still accepts legacy keys.
- The public Dashboard link keeps the same document while uploads are unfinished. The navigation regression now uses the actual menu link.
- Closing the photo swiper viewer invalidates pending navigation so delayed photo data cannot reopen it.
- Upload completion reuses the staging key already read under lock. A photo deleted before the final read returns a handled 404.

## Verification

The production build, type check, formatting checks, and 76 runtime checks passed, including isolated production outage recovery. Desktop and mobile browser upload continuity passed. The cleanup CLI, maintenance route and protected photo delivery passed against local database and object storage. The stylesheet review found the same selectors and declarations across the shared and admin files combined. Production checks use public reads. Cleanup and upload operations were exercised against local fixtures.

PR #126 deployed at `901b58b258cbe046a3d5bd13463159d2409bb0a5`. Vercel deployment `dpl_G6m1Zm93yfeAAw2xXFekY1siHJCK` is ready on the canonical domain. Live smoke checks covered Home, Garden, an anniversary category and page, a WebP card, sign-in, and the music endpoint. Anonymous admin and maintenance requests remained gated.
