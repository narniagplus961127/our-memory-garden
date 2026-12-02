# Music recovery controls and persistent song uploads

Status: resolved
Type: task

## Scope

- Add Retry to failed music-settings loads and a recoverable stale-save flow that preserves the administrator's draft.
- Keep one music upload and its progress alive across administrator page navigation, with a persistent status panel, retry and cancellation.
- Warn before a full refresh/close; stop and clear jobs on sign-out or account change. Do not persist recordings or credentials in browser storage.
- Preserve existing photo uploads, current song, privacy checks and stale-edit protection.
- Automatic deployment checks were explicitly removed from scope by the user; do not add CI workflows or build gates.

## Validation planned

- Deterministic recovery/upload lifecycle regressions, isolated music service checks, responsive UI checks, typecheck, formatting and production build.
- Commit, push, deploy and verify the live website.

## Implementation

- Added a settings session that retries failed reads, keeps draft changes on reload, adopts remote values for untouched fields, blocks stale saves until reload, and ignores aborted/outdated responses.
- Added a root-level single-song upload controller and status panel with percentage progress, retry, cancellation, a settings link and completed/failed status that survives admin navigation. A completion retry reuses uploaded bytes.
- The root provider retains work in memory; account boundaries and same-/other-tab sign-out clear it. Sign-out confirms unfinished music as well as photo uploads. Full refresh/close warns while work or a retryable file remains.
- Existing MP3 validation, direct signed storage uploads, API authorization/concurrency protection and public playback/cache behavior are preserved. No CI workflows, build gates or deployment configuration changes were added.

## Verification

- 20 runtime checks pass, including six new recovery/upload lifecycle cases.
- Three isolated music services pass, including a real signed-storage transfer with screen-subscriber replacement and exactly one publication, existing upload/privacy validation and lost-response save retry.
- Full formatting, typecheck, diff checks and the production build pass.
- Local two-tab UI: a stale save was blocked; Reload latest settings preserved the draft title and adopted the other tab's changed volume.
- Local mobile UI: file chooser uploaded a synthetic MP3 successfully; status remained visible on Pages after navigation. At 390px the document had no horizontal overflow, and checked flows produced no browser errors. The file chooser needed separate event/click/selection calls after an earlier automation stall.

## Limitations

- Uploads survive navigation within this open browser tab. Closing or refreshing the tab does not retain the selected file; cancellation during finalization cannot undo a server commit already in progress.
- Public music settings retain the existing cache policy (up to 60 seconds). Personal production music/content were not changed during verification.

## Delivery

- Source commit `9fb8b00ade09b01ddbb0dd6617507215dfc9c831`; PR #87 merged as `cd0f33a864577363ede8e2b25678b8d4d7a3a495`.
- Production deployment `dpl_2Y9gg9NCRKwDZcBtgTVgTttUzr8G` is READY on the canonical website.
- Live homepage and music controls load without browser errors; the existing song title remains Can't Help Falling in Love. Administrator recovery/upload journeys were verified with local synthetic data, leaving production settings/audio untouched.
- Temporary local app, database and storage services stopped. The delayed-storage diagnostic and generated silent recording were removed. No automatic deployment checks were added.
