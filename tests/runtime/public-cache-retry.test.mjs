import "../helpers/source-modules.mjs";
import { registerHooks } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server.js";
registerHooks({
  resolve(specifier, context, next) {
    return next(
      specifier === "next/server" ? "next/server.js" : specifier,
      context,
    );
  },
  load(url, context, next) {
    if (url.endsWith("/src/lib/server/db.ts"))
      return {
        format: "module",
        shortCircuit: true,
        source: `export function database(){return async()=>[{revision:globalThis.cacheRetryFixture}];}`,
      };
    return next(url, context);
  },
});
const { proxy } = await import("../../src/proxy.ts");
const { publicCacheProof } =
  await import("../../src/lib/server/public-cache.ts");
test("a concurrent public revision follows a fresh key and bounds retries without permitting unauthenticated direct cache access", async () => {
  const before = {
    database: process.env.DATABASE_URL,
    secret: process.env.NEON_AUTH_COOKIE_SECRET,
    enabled: process.env.GARDEN_PUBLIC_CACHE,
  };
  const old = "v2-" + "1".repeat(32),
    latest = "v2-" + "2".repeat(32),
    path = "/garden/memory";
  try {
    process.env.DATABASE_URL = "postgres://local-fixture-only";
    process.env.NEON_AUTH_COOKIE_SECRET = "local-cache-retry-secret-only";
    process.env.GARDEN_PUBLIC_CACHE = "1";
    globalThis.cacheRetryFixture = latest;
    const internal = "https://garden.test/public-cache/" + old + path;
    const untrusted = await proxy(new NextRequest(internal));
    assert.equal(untrusted.status, 404);
    const proof = publicCacheProof(old, path);
    const fresh = await proxy(
      new NextRequest(internal, {
        headers: { "x-garden-public-cache": proof },
      }),
    );
    assert.equal(
      new URL(fresh.headers.get("x-middleware-rewrite")).pathname,
      "/public-cache/" + latest + path,
    );
    assert.equal(
      fresh.headers.get("x-middleware-request-x-garden-public-cache-retry"),
      "1",
    );
    const busy = await proxy(
      new NextRequest(internal, {
        headers: {
          "x-garden-public-cache": proof,
          "x-garden-public-cache-retry": "2",
        },
      }),
    );
    assert.equal(busy.status, 503);
    assert.equal(busy.headers.get("cache-control"), "private, no-store");
    assert.equal(busy.headers.get("vercel-cdn-cache-control"), "no-store");
  } finally {
    for (const [key, value] of [
      ["DATABASE_URL", before.database],
      ["NEON_AUTH_COOKIE_SECRET", before.secret],
      ["GARDEN_PUBLIC_CACHE", before.enabled],
    ])
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    delete globalThis.cacheRetryFixture;
  }
});
