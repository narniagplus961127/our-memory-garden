import test from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { createHmac } from "node:crypto";
import { call, login } from "../helpers/service.mjs";

// Cache-hit assertions require an isolated catalogue. Run this suite separately
// or with --test-concurrency=1 when other suites publish/edit public fixtures.

test("anonymous render hits are invalidated by edits and privacy changes; administrator and filtered reads stay dynamic", async () => {
  assert.equal(new URL(process.env.TEST_BASE_URL).hostname, "127.0.0.1");
  assert.equal(new URL(process.env.DATABASE_URL).hostname, "127.0.0.1");
  const cookie = await login();
  let page = await (
    await call(
      "/api/pages",
      "POST",
      { title: "Cache fixture " + crypto.randomUUID() },
      cookie,
    )
  ).json();
  assert.ok(page.id);
  const sql = postgres(process.env.DATABASE_URL, { max: 1 });
  const endpoint = "/api/pages/" + page.id;
  const update = async (body) => {
    const r = await call(
      endpoint,
      "PATCH",
      { version: page.version, ...body },
      cookie,
    );
    assert.equal(r.status, 200);
    page = await r.json();
  };
  const read = async (headers = {}) => {
    const r = await fetch(process.env.TEST_BASE_URL + "/garden/" + page.slug, {
      headers,
    });
    return { r, body: await r.text() };
  };
  try {
    await update({ visibility: "public", text: "Public cached body one" });
    const first = await read();
    assert.equal(first.r.status, 200);
    assert.equal(first.r.headers.get("x-garden-public-cache"), null);
    assert.ok(first.body.includes("Public cached body one"));
    const cached = await read();
    assert.equal(cached.r.headers.get("x-nextjs-cache"), "HIT");
    assert.ok(!cached.body.includes("Garden tools"));
    const admin = await read({ cookie });
    assert.equal(admin.r.status, 200);
    assert.notEqual(admin.r.headers.get("x-nextjs-cache"), "HIT");
    assert.ok(admin.body.includes("Garden tools"));
    await update({ text: "Public cached body two" });
    const edited = await read();
    assert.equal(edited.r.status, 200);
    assert.ok(edited.body.includes("Public cached body two"));
    assert.ok(!edited.body.includes("Public cached body one"));
    const revision = edited.body.match(/v2-[a-f0-9]{32}/)?.[0];
    assert.ok(
      revision,
      "the rendered route identifies its actual scoped cache revision",
    );
    for (const path of [
      "/public-cache/" + revision + "/garden/" + page.slug,
      "/%70ublic-cache/" + revision + "/garden/" + page.slug,
    ])
      assert.equal((await fetch(process.env.TEST_BASE_URL + path)).status, 404);
    const proof = createHmac("sha256", process.env.NEON_AUTH_COOKIE_SECRET)
      .update(`garden-public-cache-v1:${revision}:/garden/${page.slug}`)
      .digest("hex");
    assert.equal(
      (
        await fetch(
          process.env.TEST_BASE_URL +
            "/public-cache/" +
            revision +
            "/garden/" +
            page.slug,
          { headers: { "x-garden-public-cache": proof } },
        )
      ).status,
      200,
      "the proof is valid before revocation",
    );
    await update({ visibility: "private" });
    assert.equal((await read()).r.status, 404);
    assert.equal(
      (
        await fetch(
          process.env.TEST_BASE_URL +
            "/public-cache/" +
            revision +
            "/garden/" +
            page.slug,
          { headers: { "x-garden-public-cache": proof } },
        )
      ).status,
      404,
      "even a previously valid internal proof cannot serve a revoked revision",
    );
    assert.equal((await read({ cookie })).r.status, 200);
    const filtered = await fetch(
      process.env.TEST_BASE_URL + "/garden?search=never-found-cache-fixture",
    );
    assert.notEqual(filtered.headers.get("x-nextjs-cache"), "HIT");
    const before = (
      await sql`select revision from garden_public_revision where singleton`
    )[0].revision;
    await assert.rejects(
      sql.begin(async (tx) => {
        await tx`update pages set visibility='public',title=title||' rollback probe' where id=${page.id}`;
        const after = (
          await tx`select revision from garden_public_revision where singleton`
        )[0].revision;
        assert.ok(BigInt(after) > BigInt(before));
        throw new Error("fixture rollback");
      }),
      /fixture rollback/,
    );
    assert.equal(
      (
        await sql`select revision from garden_public_revision where singleton`
      )[0].revision,
      before,
      "rolled-back content must not change the live revision",
    );
  } finally {
    await call("/api/pages/" + page.id + "/trash", "POST", {}, cookie);
    await sql.end();
  }
});
