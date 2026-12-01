# Site-wide background music

Status: resolved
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

## Delivery

- PR #82 merged as `193573a97e4314f83ade85b3e8ead30b3caf7346`.
- Production deployment `dpl_EReJTGjiZEKaFTtvwgzYTyazZjJu` is READY on `our-memory-garden.vercel.app`.
- Live public homepage loaded without browser errors. Music API returns disabled until an upload; anonymous admin configuration returns 401 and nonexistent audio returns 404. Production Settings correctly requires sign-in; authenticated settings/playback were verified locally.
- Final MP3 service check passed after switching music to the existing browser-upload-enabled originals bucket. Final build passed.
- Owner next step: Settings → Music, upload an MP3 (up to 15 MB), enable website music and save. Default title is 《告白氣球》 by 周杰倫. No commercial recording was downloaded or included.
