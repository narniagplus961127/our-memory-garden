# Recover template drafts and bound stalled saves

Type: task
Status: resolved

## Request

Give template edits account-scoped device recovery, clear recovery on sign-out, and bound page/details/template save requests while preserving safe retry after an uncertain server outcome.

## Delivery

Template drafts now use validated, bounded, account/template/tab-scoped device
recovery. An older base requires an explicit choice when saved content changed;
reloading preserves that unresolved base rather than silently overwriting it.
Successful saves remove the copy; sign-out clears recovery and stops the editor.

Page, details and template saves have a 30-second deadline covering both headers
and JSON reading. A timeout preserves edits. Existing page conflict merging and
idempotent revisions handle uncertain outcomes; templates read back the saved
version before retrying an uncertain write. A conflicting readback offers the
same explicit content choice. No write is automatically replayed by the transport.

Validated with stalled fetch/body responses, parser/account isolation, and the
real TemplateEditor mounted in a DOM fixture: recover, reload unresolved conflict,
choose a draft, save, clear recovery and sign out. Production build/TypeScript
and existing concurrent save/import checks are included in release validation.

Released in PR #121 / production `dpl_6dWyMDS7qdzv6FgesaooV65ioEZb` on
2026-12-13. Authenticated production content was not used as a test fixture;
recovery and conflict behavior were exercised locally.
