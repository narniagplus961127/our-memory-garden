import test from "node:test";
import assert from "node:assert/strict";

const base = process.env.TEST_BASE_URL;
test("music upload, access, optimistic concurrency and storage redirects", async () => {
  assert.equal(new URL(base).hostname, "127.0.0.1", "Local fixture only");
  let cookie = "";
  const call = (path, body, authenticated = true, origin = base) =>
    fetch(base + path, {
      method: body ? "POST" : "GET",
      redirect: "manual",
      headers: {
        Origin: origin,
        "Content-Type": "application/json",
        ...(authenticated ? { Cookie: cookie } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  const auth = await call("/api/auth/sign-in/email", {
    email: process.env.TEST_ADMIN_EMAIL,
    password: process.env.TEST_ADMIN_PASSWORD,
  });
  assert.equal(auth.status, 200);
  cookie = auth.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  assert.equal((await call("/api/admin/music", undefined, false)).status, 401);
  assert.equal(
    (await call("/api/admin/music", { action: "save" }, false)).status,
    401,
  );
  assert.equal(
    (
      await call(
        "/api/admin/music",
        { action: "save" },
        true,
        "https://untrusted.example",
      )
    ).status,
    403,
  );
  let current = await (await call("/api/admin/music")).json();
  const change = async (body) => {
    const response = await call("/api/admin/music", body);
    const data = await response.json();
    assert.equal(response.status, 200, JSON.stringify(data));
    return data;
  };
  assert.equal(
    (
      await call("/api/admin/music", {
        action: "upload",
        name: "bad.html",
        size: 100,
        version: current.version,
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await call("/api/admin/music", {
        action: "upload",
        name: "big.mp3",
        size: 16 * 1024 * 1024,
        version: current.version,
      })
    ).status,
    400,
  );
  // MPEG-1 Layer III silent frames, generated locally; no third-party recording.
  const frame = Buffer.alloc(417);
  frame.set([0xff, 0xfb, 0x90, 0x64]);
  const bytes = Buffer.concat(Array.from({ length: 200 }, () => frame));
  const upload = await change({
    action: "upload",
    name: "Local silent music.mp3",
    size: bytes.length,
    version: current.version,
  });
  assert.equal(
    (
      await fetch(upload.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": "audio/mpeg" },
        body: bytes,
      })
    ).status,
    200,
  );
  current = await change({ action: "complete", id: upload.id });
  const retry = await change({ action: "complete", id: upload.id });
  assert.equal(
    current.version,
    retry.version,
    "Completing again is idempotent",
  );
  const audio = "/api/music/audio?track=" + upload.id;
  current = await change({
    action: "save",
    enabled: false,
    title: "Garden fixture",
    volume: 0.2,
    version: current.version,
  });
  assert.equal((await call(audio, undefined, false)).status, 404);
  assert.equal(
    (await call("/api/admin/music/audio?track=" + upload.id)).status,
    302,
    "Admins can preview disabled music",
  );
  assert.equal(
    (await call("/api/admin/music/audio?track=" + upload.id, undefined, false))
      .status,
    401,
  );
  const staleVersion = current.version;
  current = await change({
    action: "save",
    enabled: true,
    title: "Garden fixture",
    volume: 0.2,
    version: current.version,
  });
  assert.equal(
    (
      await call("/api/admin/music", {
        action: "save",
        enabled: true,
        title: "Stale",
        volume: 0.2,
        version: staleVersion,
      })
    ).status,
    409,
  );
  const publicSettings = await (
    await call("/api/music", undefined, false)
  ).json();
  assert.equal(publicSettings.trackId, upload.id);
  assert.equal(publicSettings.filename, undefined);
  const redirect = await call(audio, undefined, false);
  assert.equal(redirect.status, 302);
  const location = redirect.headers.get("location");
  assert.notEqual(
    new URL(location).port,
    new URL(base).port,
    "Audio bytes bypass the app origin",
  );
  const partial = await fetch(location, { headers: { Range: "bytes=0-9" } });
  assert.equal(partial.status, 206);
  assert.deepEqual(
    Buffer.from(await partial.arrayBuffer()),
    bytes.subarray(0, 10),
  );
  assert.equal(
    (
      await call(
        "/api/music/audio?track=" + crypto.randomUUID(),
        undefined,
        false,
      )
    ).status,
    404,
  );
  const invalid = await change({
    action: "upload",
    name: "Fake.mp3",
    size: 10,
    version: current.version,
  });
  await fetch(invalid.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": "audio/mpeg" },
    body: Buffer.alloc(10),
  });
  assert.equal(
    (await call("/api/admin/music", { action: "complete", id: invalid.id }))
      .status,
    400,
  );
  assert.equal(
    (await (await call("/api/music", undefined, false)).json()).trackId,
    upload.id,
    "Invalid upload preserves the existing song",
  );
});
