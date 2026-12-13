# Complete the protected-preview media WAF rehearsal

Type: task
Status: needs-info

## Request and prepared result

The owner approved the overall-review follow-ups. Tickets 180–182 are delivered
through PR #121. The media WAF still requires the separate protected-preview
rehearsal from ticket 177 before production blocking is enabled.

Active configuration readback on 2026-12-13: version 6, valid active media rule
`rule_garden_media_read_rate_limit_o3dYZy`, GET/HEAD photo-byte paths only,
2,400/minute/IP, fixed window 60 seconds, nested action **Log**. The existing
authentication monitor also remains Log. No firewall changes were made in this
follow-up release.

## Concrete next step

Use the existing protected manual preview
`dpl_5G5vcoxNdSA56P8oKD7cVfCLu5GY`. After explicit approval for a 23-hour link
usable by anyone holding it, verify the link duration and preview identity;
rehearse a preview-only low threshold, verify normal below-threshold reads,
429/Retry-After above it, exclusion of upload/auth/maintenance, and recovery.
Restore observation settings even if a test fails. Only then enable the generous
production threshold after reviewing legitimate traffic; retain rollback to Log.

The previous automatic approval review rejected protected-preview fetching because
the tool can create a shareable link, expanding access. No link was created and
no protection bypass or alternative sharing mechanism has been attempted. The
owner's general “proceed all” did not explicitly approve this access expansion.

## Instruction source

The Vercel Firewall skill at
`C:/Users/QW/.codex/plugins/cache/openai-curated-remote/vercel/0.54.1/skills/vercel-firewall/SKILL.md`
requires: “Block in preview first.” The unresolved access approval, rather than
application implementation or ordinary deployment approval, prevents completing
that rehearsal. The user has already authorized automatic application releases.
