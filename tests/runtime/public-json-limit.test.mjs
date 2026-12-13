import "../helpers/source-modules.mjs";
import { registerHooks } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";
let lookups = 0;
registerHooks({
  load(url, context, next) {
    if (url.endsWith("/src/lib/server/auth.ts"))
      return {
        format: "module",
        shortCircuit: true,
        source: `export async function currentAdministrator(){globalThis.publicReadLookups++;return null;}`,
      };
    return next(url, context);
  },
});
const page = await import("../../src/app/api/pages/[id]/route.ts");
const grid = await import("../../src/app/api/page-grid/route.ts");
const photos =
  await import("../../src/app/api/pages/[id]/photo-grid/[block]/route.ts");
test("public JSON reads share a warm-process limit before session/database work", async () => {
  globalThis.publicReadLookups = 0;
  try {
    for (let n = 0; n < 180; n++) {
      const response = await page.GET(
        new Request("https://garden.test/api/pages/invalid"),
        { params: Promise.resolve({ id: "invalid" }) },
      );
      assert.equal(response.status, 404);
    }
    lookups = globalThis.publicReadLookups;
    for (const [handler, path, params] of [
      [page.GET, "/api/pages/invalid", { id: "invalid" }],
      [grid.GET, "/api/page-grid", {}],
      [
        photos.GET,
        "/api/pages/invalid/photo-grid/invalid",
        { id: "invalid", block: "invalid" },
      ],
    ]) {
      const response = await handler(
        new Request("https://garden.test" + path),
        { params: Promise.resolve(params) },
      );
      assert.equal(response.status, 429);
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      assert.ok(Number(response.headers.get("retry-after")) > 0);
    }
    assert.equal(
      globalThis.publicReadLookups,
      lookups,
      "limited requests do no session work",
    );
  } finally {
    delete globalThis.publicReadLookups;
  }
});
