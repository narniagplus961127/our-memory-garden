import test from "node:test";
import assert from "node:assert/strict";
import {
  cacheablePublicPath,
  canCachePublicRequest,
  publicCachePath,
} from "../../src/lib/public-cache-path.ts";

test("only anonymous unfiltered public reads can share rendered pages", () => {
  for (const path of [
    "/",
    "/garden",
    "/garden/our-memory",
    "/category/anniversary",
  ]) {
    assert.equal(cacheablePublicPath(path), true);
    assert.equal(
      canCachePublicRequest(new Request("https://garden.test" + path)),
      true,
    );
    assert.equal(
      publicCachePath("32", path),
      "/public-cache/32" + (path === "/" ? "" : path),
    );
  }
  for (const path of [
    "/admin",
    "/login",
    "/p/id",
    "/garden/a/b",
    "/garden/UPPER",
    "/api/pages",
    "/public-cache/32",
  ])
    assert.equal(cacheablePublicPath(path), false);
  for (const headers of [
    { cookie: "session=secret" },
    { authorization: "Bearer token" },
    { "next-action": "action" },
  ])
    assert.equal(
      canCachePublicRequest(
        new Request("https://garden.test/garden", { headers }),
      ),
      false,
    );
  for (const query of [
    "?page=2",
    "?search=love",
    "?year=2024",
    "?category=one",
  ])
    assert.equal(
      canCachePublicRequest(new Request("https://garden.test/garden" + query)),
      false,
    );
  assert.equal(
    canCachePublicRequest(
      new Request("https://garden.test/garden?_rsc=flight"),
    ),
    true,
  );
  assert.equal(
    canCachePublicRequest(
      new Request("https://garden.test/garden", { method: "POST" }),
    ),
    false,
  );
});
