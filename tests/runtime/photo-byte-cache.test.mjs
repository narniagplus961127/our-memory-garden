import test from "node:test";
import assert from "node:assert/strict";
import { PhotoByteCache } from "../../src/lib/server/photo-byte-cache.ts";

test("optimized bytes expire and least-recently-used entries respect the memory budget", () => {
  let now = 0;
  const cache = new PhotoByteCache(6, 4, 100, () => now);
  cache.put("first", new Uint8Array([1, 2, 3]));
  cache.put("second", new Uint8Array([4, 5, 6]));
  assert.deepEqual(cache.get("first"), new Uint8Array([1, 2, 3]));
  cache.put("third", new Uint8Array([7, 8, 9]));
  assert.equal(cache.get("second"), undefined);
  now = 100;
  assert.equal(cache.get("first"), undefined);
  assert.equal(cache.get("third"), undefined);
});

test("oversized bytes cannot flush the cache and replacing entries accounts for their size", () => {
  const cache = new PhotoByteCache(6, 4);
  cache.put("small", new Uint8Array([1, 2]));
  cache.put("oversized", new Uint8Array(5));
  assert.ok(cache.get("small"));
  assert.equal(cache.get("oversized"), undefined);
  cache.put("small", new Uint8Array(4));
  cache.put("another", new Uint8Array(2));
  assert.equal(cache.get("small").length, 4);
  assert.equal(cache.get("another").length, 2);
});

test("tiny photos also respect a fixed entry-count bound", () => {
  const cache = new PhotoByteCache();
  for (let id = 0; id < 257; id++) cache.put(String(id), new Uint8Array([1]));
  assert.equal(cache.get("0"), undefined);
  assert.ok(cache.get("256"));
});

test("parallel optimized reads share one storage load and reuse its bytes", async () => {
  const cache = new PhotoByteCache();
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  let reads = 0;
  const loader = async () => {
    reads++;
    await gate;
    return new Uint8Array([1, 2, 3]);
  };
  const requests = Array.from({ length: 12 }, () =>
    cache.getOrLoad("shared", loader),
  );
  release();
  const results = await Promise.all(requests);
  assert.equal(reads, 1);
  for (const bytes of results)
    assert.deepEqual(bytes, new Uint8Array([1, 2, 3]));
  assert.deepEqual(await cache.getOrLoad("shared", loader), results[0]);
  assert.equal(reads, 1);
});

test("failed and streaming reads clear pending work and can be retried", async () => {
  const cache = new PhotoByteCache();
  let reads = 0;
  const failure = async () => {
    reads++;
    throw new Error("Temporary storage failure");
  };
  const results = await Promise.allSettled([
    cache.getOrLoad("retry", failure),
    cache.getOrLoad("retry", failure),
  ]);
  assert.equal(reads, 1);
  assert.ok(results.every((result) => result.status === "rejected"));
  assert.deepEqual(
    await cache.getOrLoad("retry", async () => new Uint8Array([4])),
    new Uint8Array([4]),
  );
  assert.equal(
    await cache.getOrLoad("stream", async () => undefined),
    undefined,
  );
  assert.deepEqual(
    await cache.getOrLoad("stream", async () => new Uint8Array([5])),
    new Uint8Array([5]),
  );
});
