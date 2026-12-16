import "../helpers/source-modules.mjs";
import { registerHooks } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";

registerHooks({
  load(url, context, next) {
    if (url.endsWith("/src/components/lazy-photo-viewer.tsx"))
      return {
        format: "module",
        shortCircuit: true,
        source: `
          import { createElement as h } from "react";
          export const PhotoViewer = ({ navigation, onClose }) =>
            h("div", { role: "dialog", "data-index": navigation.index },
              h("button", { onClick: () => navigation.onMove(1) }, "Next"),
              h("button", { onClick: onClose }, "Close"));
        `,
      };
    return next(url, context);
  },
});

const { PhotoSwiperBlock } =
  await import("../../src/components/photo-swiper-block.tsx");
const { photoGridBatchSize } = await import("../../src/lib/photo-grid.ts");

test("closing the carousel viewer stays closed when a pending batch arrives", async () => {
  const window = new Window({ url: "https://garden.test" });
  const keys = [
    "window",
    "document",
    "IS_REACT_ACT_ENVIRONMENT",
    "ResizeObserver",
    "IntersectionObserver",
    "fetch",
  ];
  const previous = new Map(
    keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
  );
  class Observer {
    observe() {}
    disconnect() {}
  }
  let receiveBatch;
  const pending = new Promise((resolve) => {
    receiveBatch = resolve;
  });
  let requests = 0;
  for (const [key, value] of Object.entries({
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
    ResizeObserver: Observer,
    IntersectionObserver: Observer,
    fetch: () => {
      requests++;
      return pending;
    },
  }))
    Object.defineProperty(globalThis, key, { configurable: true, value });

  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const photo = (index) => ({
    entryId: String(index),
    photoId: String(index),
    width: 640,
    height: 480,
    alt: "",
    caption: "",
  });
  const dialog = () => host.querySelector('[role="dialog"]');
  const clickViewer = (label) => {
    const button = [...dialog().querySelectorAll("button")].find(
      (item) => item.textContent === label,
    );
    assert.ok(button);
    button.click();
  };
  try {
    await act(() =>
      root.render(
        h(PhotoSwiperBlock, {
          photoAnimation: "none",
          url: "/api/photos?revision=1",
          initial: {
            photos: Array.from({ length: photoGridBatchSize }, (_, i) =>
              photo(i),
            ),
            total: photoGridBatchSize + 1,
            next: photoGridBatchSize,
          },
        }),
      ),
    );
    await act(() => host.querySelector('[aria-label="Open Photo 1"]').click());
    for (let index = 1; index < photoGridBatchSize; index++)
      await act(async () => clickViewer("Next"));
    assert.equal(dialog().dataset.index, String(photoGridBatchSize - 1));
    await act(() => clickViewer("Next"));
    assert.equal(requests, 1);
    await act(() => clickViewer("Close"));
    assert.equal(dialog(), null);
    await act(async () => {
      receiveBatch(
        Response.json({
          photos: [photo(photoGridBatchSize)],
          total: photoGridBatchSize + 1,
          next: null,
        }),
      );
      await pending;
    });
    assert.equal(dialog(), null);
  } finally {
    await act(() => root.unmount());
    await window.happyDOM.close();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
