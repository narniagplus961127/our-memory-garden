import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { call, login } from "../helpers/service.mjs";

test("original downloads resume exact bytes without bypassing administrator access", async () => {
  const base = process.env.TEST_BASE_URL;
  assert.equal(new URL(base).hostname, "127.0.0.1");
  const cookie = await login();
  const bytes = Buffer.concat([
    await sharp({
      create: { width: 32, height: 24, channels: 3, background: "#426847" },
    })
      .jpeg()
      .toBuffer(),
    Buffer.alloc(5 * 1024 * 1024),
  ]);
  const start = await call(
    "/api/media/uploads",
    "POST",
    { name: "Range fixture.jpg", size: bytes.length, type: "image/jpeg" },
    cookie,
  );
  assert.equal(start.status, 201);
  const upload = await start.json();
  try {
    assert.equal(
      (
        await fetch(upload.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": "image/jpeg" },
          body: bytes,
        })
      ).status,
      200,
    );
    assert.equal(
      (await call(`/api/media/${upload.id}/complete`, "POST", {}, cookie))
        .status,
      200,
    );
    const path = base + `/api/media/${upload.id}/original`;
    const partial = await fetch(path, {
      headers: { Cookie: cookie, Range: "bytes=0-31" },
    });
    assert.equal(
      partial.status,
      206,
      "Original Range requests should return only the requested bytes",
    );
    assert.equal(
      partial.headers.get("content-range"),
      `bytes 0-31/${bytes.length}`,
    );
    assert.equal(partial.headers.get("cache-control"), "private, no-store");
    assert.equal(partial.headers.get("accept-ranges"), "bytes");
    assert.deepEqual(
      Buffer.from(await partial.arrayBuffer()),
      bytes.subarray(0, 32),
    );
    const tag = partial.headers.get("etag");
    assert.ok(tag);
    const tail = await fetch(path, {
      headers: { Cookie: cookie, Range: "bytes=-16", "If-Range": tag },
    });
    assert.equal(tail.status, 206);
    assert.deepEqual(
      Buffer.from(await tail.arrayBuffer()),
      bytes.subarray(-16),
    );
    const resume = await fetch(path, {
      headers: { Cookie: cookie, Range: `bytes=${bytes.length - 32}-` },
    });
    assert.equal(resume.status, 206);
    assert.deepEqual(
      Buffer.from(await resume.arrayBuffer()),
      bytes.subarray(-32),
    );
    const missing = await fetch(path, {
      headers: { Cookie: cookie, Range: `bytes=${bytes.length}-` },
    });
    assert.equal(missing.status, 416);
    assert.equal(
      missing.headers.get("content-range"),
      `bytes */${bytes.length}`,
    );
    assert.equal((await missing.arrayBuffer()).byteLength, 0);
    const full = await fetch(path, {
      headers: {
        Cookie: cookie,
        Range: "bytes=0-1",
        "If-Range": '"different-file"',
      },
    });
    assert.equal(full.status, 200);
    assert.deepEqual(Buffer.from(await full.arrayBuffer()), bytes);
    const head = await fetch(path, {
      method: "HEAD",
      headers: { Cookie: cookie, Range: "bytes=0-1" },
    });
    assert.equal(head.status, 200);
    // Next's Node response adapter strips Content-Length from route responses;
    // resume correctness is established by 206, Content-Range and exact bytes.
    assert.equal(head.headers.get("accept-ranges"), "bytes");
    assert.equal(head.headers.get("content-range"), null);
    assert.equal((await head.arrayBuffer()).byteLength, 0);
    assert.equal(
      (await fetch(path, { headers: { Range: "bytes=0-31", "If-Range": tag } }))
        .status,
      404,
    );
  } finally {
    await call(`/api/media/${upload.id}`, "DELETE", { confirm: true }, cookie);
  }
});
