// Run with --conditions=react-server, matching server-only source imports.
import "../helpers/source-modules.mjs";
import { registerHooks } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server.js";
registerHooks({
  load(url, context, next) {
    if (url.endsWith("/src/lib/server/db.ts"))
      return {
        format: "module",
        shortCircuit: true,
        source: `export function database(){ throw new Error("fixture database outage"); }`,
      };
    return next(url, context);
  },
  resolve(specifier, context, next) {
    return next(
      specifier === "next/server" ? "next/server.js" : specifier,
      context,
    );
  },
});
const { proxy } = await import("../../src/proxy.ts");

test("internal rendered cache URLs cannot be requested directly, even encoded or disabled", async () => {
  for (const path of [
    "/public-cache/1",
    "/public%2Dcache/1/garden",
    "/%70ublic-cache/1/category/anniversary",
    "/public-cache",
  ]) {
    const response = await proxy(new NextRequest("https://garden.test" + path));
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
  }
});

test("public revision outages fail closed and authenticated requests bypass rendered cache", async () => {
  const before = {
    database: process.env.DATABASE_URL,
    enabled: process.env.GARDEN_PUBLIC_CACHE,
    secret: process.env.NEON_AUTH_COOKIE_SECRET,
  };
  try {
    process.env.DATABASE_URL = "postgres://invalid:invalid@127.0.0.1:1/invalid";
    process.env.GARDEN_PUBLIC_CACHE = "1";
    process.env.NEON_AUTH_COOKIE_SECRET =
      "local-cache-gate-fixture-secret-only";
    const anonymous = await proxy(
      new NextRequest("https://garden.test/garden"),
    );
    assert.equal(anonymous.status, 503);
    assert.equal(anonymous.headers.get("cache-control"), "private, no-store");
    assert.equal(anonymous.headers.get("vercel-cdn-cache-control"), "no-store");
    assert.equal(anonymous.headers.get("x-middleware-next"), null);
    const authed = await proxy(
      new NextRequest("https://garden.test/garden", {
        headers: { cookie: "session=secret" },
      }),
    );
    assert.equal(authed.headers.get("x-middleware-next"), "1");
    // Missing configuration disables writes and takes the original dynamic path.
    delete process.env.DATABASE_URL;
    const disabled = await proxy(new NextRequest("https://garden.test/garden"));
    assert.equal(disabled.headers.get("x-middleware-next"), "1");
  } finally {
    for (const [name, value] of [
      ["DATABASE_URL", before.database],
      ["GARDEN_PUBLIC_CACHE", before.enabled],
      ["NEON_AUTH_COOKIE_SECRET", before.secret],
    ])
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
  }
});

test("image permission outages fail closed even when new CDN writes are disabled", async () => {
  const previousDatabase = process.env.DATABASE_URL;
  const previousCache = process.env.GARDEN_MEDIA_CDN_CACHE;
  try {
    delete process.env.DATABASE_URL;
    process.env.GARDEN_MEDIA_CDN_CACHE = "0";
    for (const kind of [
      "display",
      "%64isplay",
      "thumb-320",
      "%74humb-320",
      "card-320",
      "card-480",
      "%63ard-640",
    ]) {
      const response = await proxy(
        new NextRequest(
          "http://127.0.0.1/api/media/11111111-1111-4111-8111-111111111111/" +
            kind,
          { headers: { "x-garden-media-gate": "a".repeat(64) } },
        ),
      );
      assert.equal(response.status, 503);
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      assert.equal(
        response.headers.get("vercel-cdn-cache-control"),
        "no-store",
      );
      assert.equal(response.headers.get("x-middleware-next"), null);
    }
  } finally {
    if (previousDatabase === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousDatabase;
    if (previousCache === undefined) delete process.env.GARDEN_MEDIA_CDN_CACHE;
    else process.env.GARDEN_MEDIA_CDN_CACHE = previousCache;
  }
});
