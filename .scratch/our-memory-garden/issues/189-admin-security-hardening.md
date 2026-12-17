# 189 — Administrator browser security and dependency patch

Type: task
Status: resolved

Patch the production `semver` dependency and enforce a stricter browser content security policy on admin documents. Keep sign-in, recovery, direct uploads, and the visual editor's isolated custom embeds working. Preserve public document caching. The owner deferred the Vercel Firewall change while using Hobby.

## Answer

- Patched the transitive `semver` dependency to 7.8.6.
- Enforced a fresh script nonce on admin documents and kept the configured storage origin available for direct uploads and music previews. The sign-in form opens a fresh admin document so the browser applies its policy immediately.
- Kept scripted embeds in sandboxed frames. The admin preview response requires a current administrator, a same-origin submission, and a bounded body. It is private and uncached.
- Kept the existing public cache path. Vercel Firewall enforcement remains deferred.

## Verification

The production build, npm production audit, and production-mode mock Neon Auth checks passed. Twelve focused desktop and mobile Chromium checks covered sign-in, recovery, dashboard links, scripted embeds, photo uploads, and sign-out during an upload. Local object-storage tests and a browser check verified that the signed music preview still loads under the policy. Hosted authenticated flows use the same policy and were exercised with local fixtures.
