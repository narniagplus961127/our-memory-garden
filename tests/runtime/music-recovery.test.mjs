import test from "node:test";
import assert from "node:assert/strict";
import { MusicSettingsSession } from "../../src/lib/music-settings-session.ts";
import { MusicUpload } from "../../src/lib/music-upload.ts";
import { requestMusic, MusicRequestError } from "../../src/lib/music-client.ts";

const saved = {
  enabled: true,
  title: "Garden song",
  volume: 0.2,
  trackId: "track-one",
  version: 1,
};
const tick = () => new Promise((resolve) => setImmediate(resolve));
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
};
const song = () =>
  new File([new Uint8Array(100)], "garden.mp3", { type: "audio/mpeg" });

test("failed music settings can retry; conflict reload keeps edits and adopts untouched remote fields", async () => {
  let reads = 0,
    writes = 0;
  const requests = [];
  const session = new MusicSettingsSession(async (body) => {
    if (!body) {
      reads++;
      if (reads === 1) throw Error("Connection lost");
      return reads === 2 ? saved : { ...saved, volume: 0.6, version: 2 };
    }
    requests.push(body);
    if (++writes === 1) throw new MusicRequestError("Changed elsewhere", 409);
    return { ...saved, ...body, version: 3 };
  });
  await session.load();
  assert.equal(session.getSnapshot().busy, false);
  assert.match(session.getSnapshot().error, /Connection/);
  await session.load();
  session.edit({ title: "My unsaved title" });
  await session.save();
  assert.equal(session.getSnapshot().conflict, true);
  await session.save();
  assert.equal(
    writes,
    1,
    "Must reload before a conflicting save can be retried",
  );
  await session.load();
  assert.deepEqual(session.getSnapshot().draft, {
    enabled: true,
    title: "My unsaved title",
    volume: 0.6,
  });
  assert.equal(session.getSnapshot().conflict, false);
  await session.save();
  assert.equal(requests[1].version, 2);
  assert.equal(requests[1].title, "My unsaved title");
  assert.equal(session.getSnapshot().saved.version, 3);
});

test("late loads and old upload results cannot overwrite newer settings or edits made during reload", async () => {
  const pending = deferred();
  let reads = 0;
  const session = new MusicSettingsSession(() =>
    ++reads === 1 ? Promise.resolve(saved) : pending.promise,
  );
  await session.load();
  const load = session.load();
  session.edit({ title: "Typed during reload" });
  session.adopt({ ...saved, trackId: "new-song", version: 4 });
  pending.resolve({ ...saved, version: 2 });
  await load;
  assert.equal(session.getSnapshot().saved.version, 4);
  assert.equal(session.getSnapshot().draft.title, "Typed during reload");
  const cancelled = deferred();
  const unmounted = new MusicSettingsSession(() => cancelled.promise);
  const result = unmounted.load();
  unmounted.cancel();
  cancelled.resolve(saved);
  await result;
  assert.equal(unmounted.getSnapshot().saved, null);
});

test("music upload survives consumer changes and retries completion without transferring again", async () => {
  const transfer = deferred();
  let initiations = 0,
    transfers = 0,
    completions = 0;
  const upload = new MusicUpload(
    {
      initiate: async () => {
        initiations++;
        return { id: "upload-one", uploadUrl: "https://storage.test/song" };
      },
      transfer: async (_url, _file, _signal, progress) => {
        transfers++;
        progress(40);
        await transfer.promise;
      },
      complete: async () => {
        if (++completions === 1) throw Error("Lost completion response");
        return { ...saved, version: 2 };
      },
    },
    1024,
  );
  const unsubscribe = upload.subscribe(() => {});
  upload.start("admin-one", song(), 1);
  await tick();
  assert.equal(upload.getSnapshot().progress, 40);
  unsubscribe();
  let updates = 0;
  upload.subscribe(() => updates++);
  upload.start("admin-one", new File([new Uint8Array(100)], "another.mp3"), 1);
  assert.equal(
    upload.getSnapshot().name,
    "garden.mp3",
    "Only one upload at a time",
  );
  transfer.resolve();
  await tick();
  assert.equal(upload.getSnapshot().canRetry, true);
  upload.retry();
  await tick();
  assert.equal(upload.getSnapshot().phase, "Ready");
  assert.equal(upload.getSnapshot().result.version, 2);
  assert.deepEqual([initiations, transfers, completions], [1, 1, 2]);
  assert.ok(updates > 0);
});

test("cancel and sign-out prevent late upload work from publishing into a new account", async () => {
  const old = deferred();
  let calls = 0;
  const upload = new MusicUpload(
    {
      initiate: () => old.promise,
      transfer: async () => {
        calls++;
      },
      complete: async () => {
        calls++;
        return saved;
      },
    },
    1024,
  );
  upload.start("admin-one", song(), 1);
  upload.stop("unrelated-account");
  assert.equal(upload.getSnapshot().busy, true);
  upload.stop("admin-one");
  upload.bindAccount("admin-two");
  old.resolve({ id: "abandoned", uploadUrl: "https://storage.test/old" });
  await tick();
  assert.equal(calls, 0);
  assert.equal(upload.getSnapshot().phase, "Idle");
  upload.start("admin-two", song(), 1);
  upload.cancel();
  await tick();
  assert.equal(upload.getSnapshot().phase, "Cancelled");
  assert.equal(upload.getSnapshot().canRetry, false);
});

test("invalid recordings and authorization failures cannot be retried as background uploads", async () => {
  let calls = 0;
  const upload = new MusicUpload(
    {
      initiate: async () => {
        calls++;
        throw new MusicRequestError("Sign in again", 401);
      },
      transfer: async () => {},
      complete: async () => saved,
    },
    1024,
  );
  upload.start("admin-one", new File(["invalid"], "wrong.png"), 1);
  assert.equal(calls, 0);
  upload.start("admin-one", song(), 1);
  await tick();
  upload.retry();
  assert.equal(calls, 1);
  assert.equal(upload.getSnapshot().canRetry, false);
  upload.bindAccount("admin-two");
  assert.equal(upload.getSnapshot().name, "");
});

test("music requests retain HTTP conflict information and surface interrupted responses", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (_url, options) => {
      assert.equal(options.cache, "no-store");
      return Response.json({ error: "Changed elsewhere" }, { status: 409 });
    };
    await assert.rejects(
      requestMusic({ action: "save" }),
      (error) => error.status === 409,
    );
    globalThis.fetch = async () => new Response("interrupted", { status: 200 });
    await assert.rejects(requestMusic(), /interrupted/);
  } finally {
    globalThis.fetch = original;
  }
});
