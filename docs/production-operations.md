# Production operations

The canonical garden is [our-memory-garden.vercel.app](https://our-memory-garden.vercel.app). Release evidence and outstanding verification are recorded in [ticket 13](../.scratch/our-memory-garden/issues/13-production-deployment.md). A successful build alone does not establish managed sign-in, private access or backups.

## Release targets

Use the existing Vercel project `our-memory-garden` (`prj_5COdyAmNBjbzwghHZHoTFaJiHgPK`) in team `team_i8TvR77HdwslGIvNMyzZl1Yx`. It runs Node.js 24 and Singapore functions (`sin1`). Keep preview deployments disabled. Explicitly choose the production target and the exact reviewed, pushed commit; the GitHub repository is `narniagplus961127/our-memory-garden` (ID `1374595301`).

The existing Neon project is `summer-thunder-00740472`, production branch `br-tiny-pond-b3zsg455`, database `garden`, PostgreSQL 17, Singapore (`aws-ap-southeast-1`). Both `garden-originals` and `garden-display` remain private. Do not create replacements when a tool cannot connect an existing project.

Vercel production needs `AUTH_MODE=neon`, `NEXT_PUBLIC_APP_URL=https://our-memory-garden.vercel.app`, `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `GARDEN_ORIGINALS_BUCKET`, and `GARDEN_DISPLAY_BUCKET`. Credentials remain server-only and production-only. The public origin is fixed at build time and must also be a managed-auth trusted origin. Use the canonical origin for sign-in and recovery, because mutation requests reject other origins.

Before release, rehearse checked-in migrations against an isolated local database. Apply them to the intended hosted database using a private environment file containing the direct `DIRECT_DATABASE_URL`, then inspect `garden_migrations`. The build does not migrate. Never run local account/fixture setup against production. Preserve administrators, content and stored photos.

A direct API release can target the existing project without a Git link: pass `target: production`, `gitSource: {type: github, repoId: '1374595301', ref: '<reviewed branch>', sha: '<reviewed pushed SHA>'}`, and project settings `framework: nextjs`, `nodeVersion: 24.x`, `installCommand: npm ci`, `buildCommand: npm run build`, `serverlessFunctionRegion: sin1`. Confirm READY, source SHA, production target, alias assignment and anonymous canonical access. Record the deployment ID.

The existing project was connected to `narniagplus961127/our-memory-garden` on 2026-11-01; the connected Vercel Git deployment context independently confirms that exact repository link. The reviewed main push `9e60cfcbda8fe2b04cbdb4863c6506718e64f923` then automatically created production deployment `dpl_8NF6NtLTDJdmMc2vyGEizsEfb5ME`, confirming actual production delivery from `main`. Keep previews disabled. Inspect existing deployments for the exact pushed SHA before creating an explicit deployment to avoid duplicates. [Production deployment API](https://vercel.com/docs/rest-api/deployments/create-a-new-deployment), [Git production branch](https://vercel.com/docs/git#production-branch).

## Owner setup and production checks

The first owner identity and immutable administrator allowlist entry exist. The owner sets their own password using **Forgot password** on the canonical application and the emailed link, then signs in. Do not choose a password, disclose reset tokens or log authentication state. Use Account settings to create a private invitation for each additional administrator. Direct upstream registration does not grant garden access.

After owner setup, verify desktop and mobile sign-in, reload/session restoration, sign-out, private page denial anonymously, ordinary page creation/editing, navigation and public visibility changes. Verify a real photo upload, display access before/after the final public use is removed, and protected original download. Include an original larger than 4.5 MB, exact-byte comparison, authenticated Range resume and denial after sign-out. A local Better Auth fixture and direct Neon object round-trip do not prove these deployed boundaries. Use owner-authorized content and preserve it; do not seed fake production administrators or destructive fixture data.

Neon shared SMTP is available initially. The hosted reset email and its return URL require actual owner verification. Custom SMTP is recommended for production delivery/limits but is not configured here. [Managed-auth production checklist](https://neon.com/docs/auth/production-checklist).

## Monitoring and storage

Application request-size limits, per-instance throttling and the staged WAF enforcement process are documented in [request protection](request-protection.md). Optimized-image caching and its privacy/cost limits are documented in [photo delivery](photo-delivery.md). Neither process-local counters nor logging-only firewall rules are billing caps.

**Settings → Usage & alerts** provides sampled application-origin photo/backup traffic estimates and configurable in-app warnings. These are separate from provider billing and do not replace provider notifications. See [usage monitoring](usage-monitoring.md) for coverage, sampling, warning windows and retention.

In the garden, open **Settings → Storage** and use **Refresh usage**. The application paginates both private bucket inventories and shows originals, optimized displays, legacy temporary archives and staging bytes with a measurement timestamp. Database bytes come separately from `pg_database_size(current_database())`. A failed refresh marks the last confirmed value stale; unknown plan/quota values stay unavailable.

For current billed usage, allowance and plan, follow **View provider dashboard**, select **Our Memory Garden** in the Neon console and inspect project/organization usage and billing. Do not interpret physical database bytes or bucket listings as the provider's billed total. On 2026-11-01 the existing organization's returned subscription was `free_v3`; recheck the console before deciding to upgrade. [Neon monitoring](https://neon.com/docs/introduction/monitoring), [Neon plans](https://neon.com/pricing).

After each release, inspect Vercel deployment/build events and runtime logs for errors, including login and media routes; record timestamps and request IDs without passwords, cookies, reset links or credentials. Check canonical public access and an administrator session. Check Neon project Monitoring if database latency/errors rise. Review storage and provider usage weekly and after large imports. Exports and abandoned uploads also occupy storage until maintained. [Vercel runtime logs](https://vercel.com/docs/logs/runtime).

This release uses manual owner/operator checks and daily temporary-data cleanup. The owner declined automatic backups and unattended alerts on 2026-11-22; no external log drain or alert delivery is configured. If the canonical site fails, inspect the failing deployment and runtime logs before retrying. Public and admin error screens offer **Try again** without exposing internal exceptions. Failed editor saves retain existing device recovery and keep the editor retryable; keep the editor open until saved. Template edits remain in memory and should not be reloaded while unsaved. Rollback does not reverse database migrations; reconcile schema compatibility before rolling code back. PR 47 deployment `dpl_5tvpX6nup4Qo5HGK1Au5kWF2KoSr` was READY and authenticated admin navigation was verified on 2026-11-22.

## Vercel Hobby readiness (checked 2026-12-03)

The current application has no required Pro-only Vercel dependency. Admin access, invitations, page editing, templates, uploads, Sharp thumbnail generation, photo viewers and music use ordinary Next.js Functions and browser features. Garden administrators are application accounts, not Vercel team seats; Hobby's team collaboration restrictions do not impose a two-administrator limit on the garden.

The two explicit function durations (upload completion and maintenance) are 300 seconds, matching the Hobby maximum with Fluid Compute. The once-daily cron expression remains compatible; Hobby does not guarantee an exact minute. Browser inspection confirmed Fluid Compute enabled, a single Singapore region, Standard function CPU (1 vCPU/2 GB on the current Pro plan), no custom default duration (300-second placeholder), and function failover disabled. Keep Fluid Compute enabled. Hobby may provide lower CPU/memory resources, so upload processing can be slower after switching; no application memory override is configured.

The project currently selects Custom Machine → Elastic builds (next build 4 vCPU/8 GB) and Run all builds immediately. These are optional Pro build conveniences, not runtime application dependencies. Use the Hobby Basic build machine and queued builds when downgrading. No build or billing setting was changed during the audit.

Observed deployment protection is Standard Protection (`all_except_custom_domains`); password protection and trusted-IP protection are disabled. There is one existing custom authentication logging rule, no IP blocks, and no enabled rate-limit rule. This fits Hobby's three custom rules and one rate-limit rule allowance. A media monitoring proposal is recorded in [request protection](request-protection.md), not enforced.

Browser inspection confirmed the team is on Pro and Observability Plus is enabled. Plus is paid monitoring, not an application dependency; basic observability remains available on Hobby with shorter retention. Speed Insights Plus, Web Analytics Plus and paid password protection are disabled. The active firewall also returns legacy CRS logging flags; this does not establish a paid OWASP entitlement. Managed OWASP inspection is a paid feature and must not be relied on after a Hobby downgrade. No monitoring or protection settings were removed during this audit.

Hobby includes 10 GB/month Fast Origin Transfer, 100 GB/month Fast Data Transfer, one million function invocations and four active CPU hours. Exceeding limits can suspend the affected service rather than provide Pro's paid overage capacity. Smaller previews and conditional 304s help, but image responses still pass through Vercel. Neon database/Auth and object-storage charges remain separate. The plan was not changed.

References: [Hobby limits](https://vercel.com/docs/plans/hobby), [function duration](https://vercel.com/docs/functions/configuring-functions/duration), [daily cron limits](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing), [Observability Plus](https://vercel.com/docs/observability/observability-plus), [managed firewall rulesets](https://vercel.com/docs/vercel-firewall/vercel-waf/managed-rulesets).

## Export removal

Garden archive export and editor page JSON downloads were removed at the owner's request on 2026-11-26. Their creation, preparation and download endpoints are unavailable. JSON imports, imports from another page or template, History and protected individual original-photo downloads remain supported. Existing downloaded files remain usable; no garden content or original photos are deleted by feature removal.

Legacy temporary archive records and stored objects remain eligible for the same bounded expiry cleanup. Storage usage still counts these bytes until cleanup succeeds. Any existing unfinished photo reservations expire with their archive; no new reservations are created. There is no automatic backup creation or archive importer.

## Expiry and staging maintenance

`vercel.json` schedules `GET /api/maintenance` daily at 19:00 UTC (03:00 Kuala Lumpur). A production-only sensitive `CRON_SECRET` of at least 32 characters is required; Vercel sends it as a bearer header. Missing/wrong authorization fails closed, and HEAD never runs cleanup. A production deployment must capture the secret before the job can run. Verify with `?dryRun=1` and the bearer header, never a secret in the URL. The endpoint logs counts only; inspect runtime logs manually. No backup creation or alert delivery runs here.

The shared cleanup implementation takes a PostgreSQL transaction advisory lock, bounds execution to approximately 200 seconds, and skips an overlapping run. Each batch selects at most 10 expired exports (50 parts each) and 100 pending uploads expired for over an hour. Large exports retire successfully deleted part rows and continue in later batches. Storage failures retain retryable state. A `deferred` result means another batch is needed; repeated failures require operator investigation. Scheduling does not guarantee delivery or impose a billing cap.

Run these from a reviewed checkout on a trusted operator machine with Node.js 24 and installed dependencies. The ignored `.env.neon.local` must point at the dedicated hosted garden and its private buckets. Inspect the target metadata without printing credentials first. Never use the local test env for hosted maintenance or publish the private env file.

```powershell
node --env-file=.env.neon.local scripts/cleanup-exports.mjs
node --env-file=.env.neon.local scripts/cleanup-media-staging.mjs
```

These are dry runs for operator inspection or backlog handling in addition to the daily job. Review the candidate IDs. Empty output from export cleanup means no eligible jobs. After review, use:

```powershell
node --env-file=.env.neon.local scripts/cleanup-exports.mjs --apply
node --env-file=.env.neon.local scripts/cleanup-media-staging.mjs --apply
```

Export maintenance deletes only validated recorded export keys and expired private snapshot/pin records, keeping retryable state if object deletion fails. `--export-id=<uuid>` can narrow it to one expired export. Staging maintenance removes recorded staging keys and partial originals/display variants belonging only to expired pending uploads. It retains audit records and never deletes ready photo bytes. Repeat dry-run/apply in bounded batches until the backlog is clear. Inspect nonzero exit/error output and retry after correcting connectivity; do not manually delete whole buckets or page/history rows. Deleting expired temporary copies never deletes already downloaded independent backups.
