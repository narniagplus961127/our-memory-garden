# Site-wide background music

Status: claimed
Type: task

## Request

Play 《告白氣球》 by 周杰倫 across the public website, with a persistent music control.

## Acceptance

- One persistent audio player across client-side public navigation; no music in admin or authentication pages.
- Attempt audible autoplay, offer explicit play when blocked, remember pause and volume choices.
- Administrator-only music settings and bounded MP3 upload directly to storage; stream from storage rather than Vercel.
- No bundled commercial recording: the owner supplies the audio file in Settings.
- Keep existing pages and photo settings unchanged.

## Limitations

- Browser policy can require a deliberate tap before audible playback.
- Full reloads and opening another tab create a separate audio session.
- Audio cannot be enabled until the owner uploads a recording they can use.

## Verification

- Production build and TypeScript passed; scoped formatting and diff checks passed.
- Five service tests passed: music upload/validation, anonymous/admin permissions, concurrency, byte-range storage redirect, and navigation regressions.
- Local browser: generated silent MP3 decoded and looped; blocked autoplay showed Play; manual playback survived brand and menu navigation; pause persisted on reload; no player in admin; 390px layout had no overflow. No browser errors.
- Migration 0028 applied to production additively. Initial title is the chosen song, default volume 20%, playback disabled until audio is uploaded.
- Internal public menu links now use client navigation after consuming the menu's history entry. Ordinary saved public anchors use the same navigation while music is enabled; modified/external/new-tab/download links retain their behavior.
- Replaced ready tracks and expired staging uploads are pruned opportunistically after successful uploads. Abandoned staging objects can remain until a later successful upload.
