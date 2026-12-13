# Request abuse protection

## Application safeguards

Authentication bodies are limited to 8 KB before database/provider access. Invitation acceptance keeps its 2 KB limit. Shared JSON parsing now counts bytes while reading and cancels oversized streams, including chunked requests and false Content-Length values. Existing explicit import limits remain unchanged. The default editor allowance still accepts one million characters (including Chinese), with a three-million-byte streaming ceiling.

Warm application instances apply fixed one-minute counters before protected route work:

| Requests                                                          | Maximum per client per instance per minute |
| ----------------------------------------------------------------- | -----------------------------------------: |
| Password recovery                                                 |                                         10 |
| Other allowed authentication actions                              |                              30 per action |
| Session endpoint                                                  |                                        300 |
| Invitation acceptance, all stages combined                        |                                         30 |
| Photo display/thumbnail/original reads, combined                  |                                      1,200 |
| Optimized photo checks before CDN access, separate Proxy instance |                                      1,200 |

Rejections return 429 with a Retry-After value and private/no-store. Cross-origin mutations remain denied. Photo throttling returns before authorization, storage fetches and usage-sample writes. Oversized bodies return 413; invalid JSON returns 400. Authentication counters are checked before reading bodies or querying administrator membership.

Only Vercel's platform-provided x-vercel-forwarded-for address is trusted when VERCEL=1. Other deployments share a conservative fallback bucket; caller-supplied forwarding headers, cookies and user agents cannot reset it. Client keys are hashed, kept only in process memory and not logged. At most 4,096 active counters are retained; new identifiers cannot evict active limits. Each scope resets after its window.

These are defense-in-depth limits, not a distributed limiter or spending cap. Cold starts and multiple instances have independent counters. A distributed attack can still generate chargeable traffic. Default platform DDoS protection remains enabled. Deployments behind another proxy need separate trusted-client configuration before changing the address policy.

## Vercel rollout

On 2026-11-22 the existing project had no custom firewall rules. A single monitoring-only rule was added for POST /api/auth/* and POST /api/invitations. The REST API applied this log-only rule immediately; reading the active configuration confirmed it is valid, firewallEnabled=true, with no blocking action. The rule ID is `rule_garden_authentication_abuse_monitoring_KKeOFi`. No blocking rule or paid plan upgrade was activated.

Review matching requests in the project's **Firewall → Traffic** before enabling distributed enforcement. Logs must include real sign-in, recovery and invitation traffic, not only failed requests. Use the existing rule rather than consuming a second rate-limit allowance; the documented Hobby allowance is one rate-limit rule per project. Do not group media reads under a low authentication threshold.

The concrete next configuration is the existing POST auth/invitation conditions with a fixed 60-second window, IP counting, and a generous initial 120-request threshold. Start with rate-limit action Log. Inspect the resulting rule and diff, review production matches, and rehearse blocking in a preview before selecting Too Many Requests (429) and publishing enforcement. Previews are currently disabled for this project: arrange an isolated approved preview rehearsal rather than enabling production blocking without it. Roll back enforcement to Log if legitimate users are affected. Leave platform DDoS mitigations enabled.

The application release and the firewall enforcement step are separate. The repository adds active per-instance limits; log-only WAF monitoring does not itself block abuse or stop billing. Provider usage alerts are still needed.

### Media monitoring proposal (2026-12-03)

The reviewed [media monitoring rule](../scripts/ops/media-read-monitoring-rule.json) targets only GET/HEAD requests for UUID photo display, original and 320/640/1280 thumbnail URLs. It proposes a generous 1,200 requests per minute per IP, fixed-window, Log action. Uploads, sign-in and maintenance do not match. With the existing authentication log rule, this would use two custom rules and Hobby's sole rate-limit slot. Keep authentication enforcement separate; choosing the one distributed rate-limit scope requires reviewing real traffic.

The connector's update endpoint applies directly to the active configuration rather than creating a draft. A temporary log-only media rule was therefore removed immediately after readback. Production retains the original authentication monitor; no new media blocking or rate-limit billing is enabled. The JSON is a reviewable proposal, not a live protection. Stage it with the Vercel CLI (`firewall rules add --json`, passing the file contents) or dashboard, inspect the diff and projected usage, then have the owner publish the log-only draft. On Pro, allowed rate-limit requests are metered; Hobby includes one million per month. Rehearse and review legitimate browsing before changing Log to 429 enforcement. Logging is not a transfer cap.

References: [Vercel client headers](https://vercel.com/docs/headers/request-headers), [WAF rate limiting and plan allowances](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting).

### Public-delivery rollout (2026-12-12)

Public document reads now have a 180/minute warm-instance limit before database
work, including filtered requests. Existing media access checks and 1,200/minute
instance limits remain. The platform media rule `rule_garden_media_read_rate_limit_o3dYZy`
is active in **Log** mode at 2,400 GET/HEAD reads per minute per IP. It covers
display/original/thumbnail/card paths under media and media-access; uploads,
authentication and maintenance do not match. The original auth monitor remains.

A temporary preview-only blocking rehearsal was configured and then restored to
Log. The preview-fetch tool was rejected by automatic approval review because it
would create a shareable protected-preview link. No production WAF blocking was
enabled without completing that rehearsal. Specific approval for temporary
preview sharing is pending. This rule consumes one rate-limit slot and allowed
requests may be metered under the project's existing Vercel plan; no plan upgrade
or new service was added. Logging is not enforcement or a spending cap.

### Public JSON reads (2026-12-13)

Page document, page-grid, photo-collection, homepage, public navigation and music
settings JSON reads share a 180/minute warm-process limit before session/database
work. Rejections return no-store 429 and Retry-After. Collection offsets are
bounded to 100,000; page-grid JSON requests have a 12,000-character selection
ceiling and return at most 1,000 cards. These limits do not change mutation
authorization or make private responses cacheable. They are process-local,
not distributed blocking or a billing cap. The separate WAF rehearsal/sharing
approval remains outstanding; no protection bypass was created for this release.
