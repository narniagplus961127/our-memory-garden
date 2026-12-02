import test from "node:test";
import assert from "node:assert/strict";
import { MusicUpload } from "../../src/lib/music-upload.ts";
import { MAX_MUSIC_BYTES } from "../../src/lib/music.ts";
import { call, login } from "../helpers/service.mjs";

test("a music upload retains progress across subscribers and publishes once through real local storage", async () => {
  assert.equal(new URL(process.env.TEST_BASE_URL).hostname, "127.0.0.1");
  const cookie = await login();
  const currentResponse = await call(
    "/api/admin/music",
    "GET",
    undefined,
    cookie,
  );
  assert.equal(currentResponse.status, 200);
  const current = await currentResponse.json();
  const frame = Buffer.alloc(417);
  Buffer.from([255, 251, 144, 100]).copy(frame);
  const file = new File(
    [Buffer.concat(Array(200).fill(frame))],
    "Local persistent music.mp3",
    { type: "audio/mpeg" },
  );
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  let transfers = 0;
  const post = async (body) => {
    const response = await call("/api/admin/music", "POST", body, cookie);
    const result = await response.json();
    assert.equal(response.status, 200, JSON.stringify(result));
    return result;
  };
  const upload = new MusicUpload(
    {
      initiate: (file, version) =>
        post({ action: "upload", name: file.name, size: file.size, version }),
      transfer: async (url, file, signal, progress) => {
        transfers++;
        progress(25);
        await gate;
        signal.throwIfAborted();
        const response = await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": "audio/mpeg" },
          body: file,
          signal,
        });
        assert.equal(response.status, 200);
        progress(100);
      },
      complete: (id) => post({ action: "complete", id }),
    },
    MAX_MUSIC_BYTES,
  );
  const waitFor = (predicate) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        unsubscribe();
        reject(Error(JSON.stringify(upload.getSnapshot())));
      }, 30000);
      const unsubscribe = upload.subscribe(() => {
        if (predicate(upload.getSnapshot())) {
          clearTimeout(timer);
          unsubscribe();
          resolve();
        }
      });
    });
  const transferring = waitFor((state) => state.progress === 25);
  const unsubscribe = upload.subscribe(() => {});
  upload.start("local-admin", file, current.version);
  await transferring;
  unsubscribe(); // The original settings screen leaves.
  assert.equal(upload.getSnapshot().busy, true);
  const ready = waitFor(
    (state) => state.phase === "Ready" || state.phase === "Error",
  );
  release(); // Another screen observes the same job.
  await ready;
  assert.equal(upload.getSnapshot().phase, "Ready", upload.getSnapshot().error);
  assert.equal(transfers, 1);
  const refreshed = await (
    await call("/api/admin/music", "GET", undefined, cookie)
  ).json();
  assert.equal(refreshed.trackId, upload.getSnapshot().result.trackId);
  assert.equal(refreshed.version, current.version + 1);
  assert.equal(refreshed.enabled, current.enabled);
});
