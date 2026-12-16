# Reduce public page assets and store card previews

Type: task
Status: resolved

Load upload features after entering administration while preserving active queues across same-tab navigation. Move administration styles out of public entry assets. Generate card previews when finalizing new uploads and retain a path for existing photos.

## Delivery

The admin layout initializes photo and music uploads. A lazy host in the root layout keeps progress and sign-out safeguards available after client navigation. Public entries omit the upload implementation and the separate admin stylesheet.

New uploads store 320, 480 and 640 px card crops. The existing card URLs and access checks serve them. Photos already in the library keep on-demand crops. Stored variants add up to three writes per new upload and are cleaned up with staging records or deleted media.

## Verification

The production build and TypeScript passed. Public entry assets from the local production server omitted upload code and admin layout CSS. Desktop browser tests covered same-tab admin and public navigation, editor photo selection, upload completion, and sign-out. Media checks confirmed that stored crops match the response bytes, require authorization for private photos, and are deleted with the photo. Existing focused runtime and protected-original checks passed.

The same two browser workflows passed on mobile. The local music upload persistence test also passed.

## Production delivery

PR #125 merged as `557464df980804e3c46afa2f13fe64e5df6534a1`. Vercel deployment `dpl_Hu4qD3f4ht4eDM59KnjJJbEFUjRJ` is ready on the canonical domain. Home and Garden each served 770,183 JS bytes and 99,710 CSS bytes before compression. Against the preceding Home sample, that is a reduction of 24,609 JS bytes and 25,324 CSS bytes. Both live routes omitted the admin stylesheet and upload implementation in initial assets. An existing card returned a WebP and its repeat request was a CDN hit. New upload storage was verified locally.
