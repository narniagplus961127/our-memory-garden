import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
const { fetchGridBatch } = await import("../../src/lib/photo-grid-client.ts");

test("photo batch requests recover from malformed replies and time out without masking cancellation", async (t) => {
  const deadline = new AbortController();
  t.mock.method(AbortSignal, "timeout", (duration) => {
    assert.equal(duration, 20000);
    return deadline.signal;
  });
  t.mock.method(
    globalThis,
    "fetch",
    async (_url, { signal }) =>
      new Promise((_resolve, reject) =>
        signal.addEventListener("abort", () => reject(signal.reason), {
          once: true,
        }),
      ),
  );
  const slow = fetchGridBatch("/photos?revision=1", 24);
  deadline.abort(new DOMException("Timed out", "TimeoutError"));
  await assert.rejects(slow, /Loading photos took too long/);
  const fresh = new AbortController();
  AbortSignal.timeout.mock.mockImplementation(() => fresh.signal);
  const cancelled = new AbortController();
  const request = fetchGridBatch("/photos?revision=1", 24, cancelled.signal);
  cancelled.abort();
  await assert.rejects(request, { name: "AbortError" });
  globalThis.fetch.mock.mockImplementation(
    async () => new Response("not JSON", { status: 502 }),
  );
  await assert.rejects(
    fetchGridBatch("/photos?revision=1", 24),
    /Could not load photos. Try again/,
  );
  globalThis.fetch.mock.mockImplementation(async () => {
    throw new TypeError("Failed to fetch");
  });
  await assert.rejects(
    fetchGridBatch("/photos?revision=1", 24),
    /Check your connection/,
  );
});
