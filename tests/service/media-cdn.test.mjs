import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { createHmac } from "node:crypto";
import { call, login } from "../helpers/service.mjs";

test("shared image delivery checks live visibility before cached copies and keeps private routes uncached", async () => {
  const base = process.env.TEST_BASE_URL;
  assert.equal(new URL(base).hostname, "127.0.0.1");
  const cookie = await login();
  const bytes = await sharp({
    create: { width: 720, height: 480, channels: 3, background: "#52744f" },
  })
    .jpeg()
    .withMetadata({ orientation: 6 })
    .toBuffer();
  const start = await call(
    "/api/media/uploads",
    "POST",
    {
      name: "CDN permission fixture.jpg",
      size: bytes.length,
      type: "image/jpeg",
    },
    cookie,
  );
  assert.equal(start.status, 201);
  const photo = await start.json();
  assert.equal(
    (
      await fetch(photo.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": "image/jpeg" },
        body: bytes,
      })
    ).status,
    200,
  );
  assert.equal(
    (await call(`/api/media/${photo.id}/complete`, "POST", {}, cookie)).status,
    200,
  );
  const path = `/api/media/${photo.id}/thumb-320`;
  const proof = createHmac("sha256", process.env.NEON_AUTH_COOKIE_SECRET)
    .update(`garden-media-cdn-v1:${photo.id}:thumb-320`)
    .digest("hex");
  const privateGate = await fetch(base + path, {
    redirect: "manual",
    headers: { "x-garden-media-gate": proof },
  });
  assert.equal(privateGate.status, 307);
  assert.equal(
    new URL(privateGate.headers.get("location"), base).pathname,
    `/api/media-access/${photo.id}/thumb-320`,
  );
  assert.match(privateGate.headers.get("cache-control"), /no-store/);
  assert.equal((await call(path)).status, 404);
  assert.equal((await call(`/api/media/${photo.id}/card-320`)).status, 404);
  const privateRead = await call(path, "GET", undefined, cookie);
  assert.equal(privateRead.status, 200);
  assert.equal(privateRead.headers.get("vercel-cdn-cache-control"), "no-store");
  let page = await (
    await call(
      "/api/pages",
      "POST",
      { title: "CDN visibility fixture" },
      cookie,
    )
  ).json();
  const content = {
    root: { props: {} },
    content: [
      {
        type: "Image",
        props: { id: "cdn-photo", photoId: photo.id, alt: "CDN fixture" },
      },
    ],
  };
  try {
    let saved = await call(
      `/api/pages/${page.id}`,
      "PATCH",
      { version: page.version, visibility: "public", content },
      cookie,
    );
    assert.equal(saved.status, 200);
    page = await saved.json();
    const publicRead = await call(path);
    assert.equal(publicRead.status, 200);
    assert.equal(publicRead.headers.get("cache-control"), "private, no-cache");
    assert.equal(
      publicRead.headers.get("vercel-cdn-cache-control"),
      "public, max-age=86400",
    );
    assert.equal(publicRead.headers.get("x-garden-media-gate"), null);
    const cachedBytes = Buffer.from(await publicRead.arrayBuffer());
    assert.ok(cachedBytes.length > 0);
    const thumbnail = await sharp(cachedBytes).metadata();
    assert.equal(thumbnail.width, 320);
    assert.equal(thumbnail.height, 480);
    assert.equal(thumbnail.exif, undefined);
    for (const width of [320, 480, 640]) {
      const cropPath = `/api/media/${photo.id}/card-${width}`;
      const crop = await call(cropPath);
      assert.equal(crop.status, 200);
      assert.equal(
        crop.headers.get("vercel-cdn-cache-control"),
        "public, max-age=86400",
      );
      const bytes = Buffer.from(await crop.arrayBuffer());
      const metadata = await sharp(bytes).metadata();
      assert.equal(metadata.width, Math.min(width, 480));
      assert.equal(metadata.height, (Math.min(width, 480) * 3) / 4);
      assert.equal(metadata.exif, undefined);
      const repeated = await call(cropPath);
      assert.deepEqual(Buffer.from(await repeated.arrayBuffer()), bytes);
      const revalidated = await fetch(base + cropPath, {
        headers: { "If-None-Match": crop.headers.get("etag") },
      });
      assert.equal(revalidated.status, 304);
      const head = await fetch(base + cropPath, { method: "HEAD" });
      assert.equal(head.status, 200);
      // Another worker may not have generated this crop yet. HEAD must not
      // read/transform the photo just to discover its byte length.
      if (head.headers.has("content-length"))
        assert.equal(head.headers.get("content-length"), String(bytes.length));
      assert.equal((await head.arrayBuffer()).byteLength, 0);
      assert.equal(head.headers.get("etag"), crop.headers.get("etag"));
    }
    const display = await call(`/api/media/${photo.id}/display`);
    const displaySize = await sharp(
      Buffer.from(await display.arrayBuffer()),
    ).metadata();
    assert.equal(displaySize.width, 480, "small images are never enlarged");
    assert.equal(displaySize.height, 720);
    const etag = publicRead.headers.get("etag");
    const direct = await fetch(
      base + `/api/media-access/${photo.id}/thumb-320`,
      { headers: { "x-garden-media-gate": proof } },
    );
    assert.equal(direct.status, 200);
    assert.equal(direct.headers.get("vercel-cdn-cache-control"), "no-store");
    assert.equal((await call(`/api/media/${photo.id}/original`)).status, 404);
    saved = await call(
      `/api/pages/${page.id}`,
      "PATCH",
      { version: page.version, visibility: "private", content },
      cookie,
    );
    assert.equal(saved.status, 200);
    page = await saved.json();
    const revoked = await fetch(base + path, { redirect: "manual" });
    assert.equal(
      revoked.status,
      307,
      "Proxy must respond before any formerly public cache body is eligible",
    );
    assert.equal((await call(path)).status, 404);
    for (const width of [320, 480, 640]) {
      const cropPath = `/api/media/${photo.id}/card-${width}`;
      assert.equal((await call(cropPath)).status, 404);
      assert.equal(
        (await fetch(base + cropPath, { method: "HEAD" })).status,
        404,
      );
      const read = await call(cropPath, "GET", undefined, cookie);
      assert.equal(read.status, 200);
      assert.equal(read.headers.get("vercel-cdn-cache-control"), "no-store");
    }
    assert.equal(
      (
        await fetch(base + path, {
          headers: { "If-None-Match": etag, "x-garden-media-gate": proof },
        })
      ).status,
      404,
    );
    assert.equal((await fetch(base + path, { method: "HEAD" })).status, 404);
    const authorized = await call(path, "GET", undefined, cookie);
    assert.equal(authorized.status, 200);
    assert.equal(
      authorized.headers.get("vercel-cdn-cache-control"),
      "no-store",
    );
    assert.deepEqual(Buffer.from(await authorized.arrayBuffer()), cachedBytes);
  } finally {
    await call(
      `/api/pages/${page.id}/trash`,
      "POST",
      { action: "trash", confirm: true, version: page.version },
      cookie,
    );
    const remove = await call(
      `/api/media/${photo.id}`,
      "DELETE",
      { confirm: true },
      cookie,
    );
    // Trashed usage can intentionally keep a photo protected from deletion.
    assert.ok([200, 409].includes(remove.status));
  }
});
