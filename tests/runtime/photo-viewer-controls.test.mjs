import "../helpers/source-modules.mjs";
import { registerHooks } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";

registerHooks({
  load(url, context, next) {
    if (url.endsWith("/src/components/modal.tsx"))
      return {
        format: "module",
        shortCircuit: true,
        source: `import {createElement as h} from 'react'; export const Modal = ({children,onKeyDown}) => h('div',{role:'dialog',onKeyDown},children);`,
      };
    return next(url, context);
  },
});
const { PhotoViewer } = await import("../../src/components/photo-viewer.tsx");
const { PhotoViewerImage } =
  await import("../../src/components/photo-viewer-image.tsx");
const { zoomPhotoAt } = await import("../../src/lib/photo-viewer-zoom.ts");

async function fixture(run) {
  const window = new Window({ url: "http://garden.test" });
  const globals = new Map();
  for (const [key, value] of Object.entries({
    window,
    document: window.document,
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
    IS_REACT_ACT_ENVIRONMENT: true,
  })) {
    globals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true });
  }
  Object.defineProperties(window.HTMLElement.prototype, {
    clientWidth: { get: () => 400, configurable: true },
    clientHeight: { get: () => 300, configurable: true },
  });
  window.HTMLElement.prototype.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    width: 400,
    height: 300,
  });
  window.HTMLElement.prototype.setPointerCapture = () => {};
  Object.defineProperty(window.HTMLImageElement.prototype, "complete", {
    get: () => false,
    configurable: true,
  });
  const host = window.document.createElement("div");
  window.document.body.append(host);
  const root = createRoot(host);
  try {
    await run({
      window,
      host,
      render: async (props) => act(() => root.render(props)),
    });
  } finally {
    await act(() => root.unmount());
    window.happyDOM.abort();
    for (const [key, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
}
async function loaded(window, image) {
  Object.defineProperties(image, {
    naturalWidth: { value: 800, configurable: true },
    naturalHeight: { value: 600, configurable: true },
  });
  await act(() => image.dispatchEvent(new window.Event("load")));
}

test("zoom preserves the image point under a fixed or moving pinch midpoint and clamps magnification", () => {
  assert.deepEqual(
    zoomPhotoAt(
      { zoom: 1, x: 0, y: 0 },
      2,
      { x: -100, y: 0 },
      { x: -50, y: 0 },
    ),
    { zoom: 2, x: 150, y: 0 },
  );
  const current = { zoom: 2, x: 30, y: -10 },
    point = { x: 100, y: 40 };
  const next = zoomPhotoAt(current, 3, point);
  assert.equal(
    (point.x - next.x) / next.zoom,
    (point.x - current.x) / current.zoom,
  );
  assert.equal(
    (point.y - next.y) / next.zoom,
    (point.y - current.y) / current.zoom,
  );
  assert.equal(zoomPhotoAt(current, 10).zoom, 4);
  assert.equal(zoomPhotoAt(current, 0).zoom, 1);
});

test("a delayed or failed sharper image retains the preview and can retry without preloading unrequested detail", async () =>
  fixture(async ({ window, host, render }) => {
    const props = {
      source: { src: "/preview" },
      detailSrc: "/detail",
      detailRequested: false,
      alt: "Our memory",
      style: { transform: "scale(1.5)" },
      onDimensions: () => {},
    };
    await render(h(PhotoViewerImage, props));
    assert.match(host.textContent, /Loading photo/);
    await loaded(window, host.querySelector("img"));
    assert.equal(host.querySelector(".photo-lightbox-detail"), null);
    await render(h(PhotoViewerImage, { ...props, detailRequested: true }));
    const preview = host.querySelector(".photo-lightbox-preview");
    assert.equal(preview.getAttribute("src"), "/preview");
    assert.notEqual(preview.style.opacity, "0");
    assert.equal(
      host.querySelector(".photo-lightbox-detail").style.opacity,
      "0",
    );
    assert.match(host.textContent, /Loading sharper photo/);
    await act(() =>
      host
        .querySelector(".photo-lightbox-detail")
        .dispatchEvent(new window.Event("error")),
    );
    assert.match(host.textContent, /Showing preview/);
    await act(() => host.querySelector("button").click());
    assert.equal(
      host.querySelector(".photo-lightbox-detail").getAttribute("src"),
      "/detail?retry=1",
    );
    await loaded(window, host.querySelector(".photo-lightbox-detail"));
    assert.equal(
      host.querySelector(".photo-lightbox-detail").style.opacity,
      "1",
    );
    assert.equal(host.querySelector(".photo-lightbox-preview"), preview);
    assert.equal(host.querySelector("[role=status]"), null);
    await render(
      h(PhotoViewerImage, {
        ...props,
        detailRequested: true,
        loadingNext: true,
      }),
    );
    assert.match(host.textContent, /Loading next photo/);
  }));

test("viewer shortcuts, scoped wheel and off-centre touch pinch share bounded zoom while swiping still navigates", async () =>
  fixture(async ({ window, host, render }) => {
    const moves = [];
    await render(
      h(PhotoViewer, {
        photo: { photoId: "photo", width: 800, height: 600 },
        navigation: {
          index: 0,
          total: 2,
          canNext: true,
          onMove: (direction) => moves.push(direction),
        },
        trigger: { current: null },
        onClose: () => {},
      }),
    );
    await loaded(window, host.querySelector("img"));
    const dialog = host.querySelector("[role=dialog]"),
      pan = host.querySelector(".photo-lightbox-pan");
    const zoom = () =>
      host.querySelector(".photo-lightbox-zoom-value").textContent;
    const key = async (value, options = {}) =>
      act(() =>
        dialog.dispatchEvent(
          new window.KeyboardEvent("keydown", {
            key: value,
            bubbles: true,
            cancelable: true,
            ...options,
          }),
        ),
      );
    await key("+");
    assert.equal(zoom(), "150%");
    await key("-");
    assert.equal(zoom(), "100%");
    await key("=", { ctrlKey: true });
    assert.equal(zoom(), "100%");
    const wheel = new window.WheelEvent("wheel", {
      deltaY: -100,
      clientX: 300,
      clientY: 150,
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperties(wheel, {
      clientX: { value: 300 },
      clientY: { value: 150 },
    });
    await act(() => pan.dispatchEvent(wheel));
    assert.equal(wheel.defaultPrevented, true);
    assert.equal(zoom(), "122%");
    assert.match(host.querySelector("img").style.transform, /translate\(-/);
    const outside = new window.WheelEvent("wheel", {
      deltaY: -100,
      bubbles: true,
      cancelable: true,
    });
    await act(() => host.dispatchEvent(outside));
    assert.equal(outside.defaultPrevented, false);
    await key("0");
    const pointer = async (type, id, x) =>
      act(() =>
        pan.dispatchEvent(
          new window.PointerEvent(type, {
            pointerId: id,
            pointerType: "touch",
            button: 0,
            clientX: x,
            clientY: 150,
            bubbles: true,
          }),
        ),
      );
    await pointer("pointerdown", 1, 50);
    await pointer("pointerdown", 2, 150);
    await pointer("pointermove", 2, 250);
    assert.equal(zoom(), "200%");
    assert.match(
      host.querySelector("img").style.transform,
      /translate\(150px, 0px\)/,
    );
    await pointer("pointerup", 2, 250);
    await pointer("pointerup", 1, 50);
    assert.equal(pan.dataset.interacting, "false");
    await key("0");
    await pointer("pointerdown", 3, 300);
    await pointer("pointerup", 3, 200);
    assert.deepEqual(moves, [1]);
    await key("ArrowRight");
    assert.deepEqual(moves, [1, 1]);
  }));
