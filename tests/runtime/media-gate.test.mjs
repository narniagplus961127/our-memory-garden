// Run with --conditions=react-server, matching server-only source imports.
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
});
const { proxy } = await import("../../src/proxy.ts");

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
