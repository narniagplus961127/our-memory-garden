import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
const { usePhotoCollection } =
  await import("../../src/components/use-photo-collection.ts");

test("returning to cached carousel photos clears an error from another batch", async () => {
  const window = new Window();
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    Response.json({ error: "Connection interrupted" }, { status: 503 });
  const initial = {
    photos: Array.from({ length: 24 }, (_, index) => ({
      entryId: String(index),
      photoId: String(index),
      width: 100,
      height: 100,
      alt: "",
      caption: "",
    })),
    next: 24,
    total: 30,
  };
  let collection;
  function Harness() {
    collection = usePhotoCollection(initial, "/api/photos?revision=1");
    return null;
  }
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  try {
    await act(async () => root.render(createElement(Harness)));
    await act(async () => collection.ensureRange(24, 25));
    assert.equal(collection.error, "Connection interrupted");
    await act(async () => collection.ensureRange(0, 1));
    assert.equal(
      collection.error,
      "",
      "A successful cached range must not retain another range's error",
    );
    assert.equal(collection.photo(0).photoId, "0");
  } finally {
    await act(async () => root.unmount());
    globalThis.fetch = previousFetch;
    window.happyDOM.abort();
  }
});
