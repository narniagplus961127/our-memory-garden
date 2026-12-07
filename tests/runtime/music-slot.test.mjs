import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { act, createElement } from "react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
const { MusicSlot, musicControlsHost } =
  await import("../../src/components/music-slot.tsx");

test("music controls wait for each streamed header slot to hydrate", async () => {
  const window = new Window();
  const previous = Object.fromEntries(
    ["window", "document", "IS_REACT_ACT_ENVIRONMENT"].map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  );
  Object.defineProperties(globalThis, {
    window: { value: window, configurable: true },
    document: { value: window.document, configurable: true },
    IS_REACT_ACT_ENVIRONMENT: { value: true, configurable: true },
  });
  const container = document.createElement("div");
  document.body.append(container);
  let root;
  const errors = [];
  try {
    for (let navigation = 0; navigation < 2; navigation++) {
      container.innerHTML = renderToString(createElement(MusicSlot));
      assert.ok(document.getElementById("garden-music-slot"));
      assert.equal(
        musicControlsHost(document),
        null,
        "server markup must not admit a portal before hydration",
      );
      await act(async () => {
        root = hydrateRoot(container, createElement(MusicSlot), {
          onRecoverableError: (error) => errors.push(error),
        });
      });
      assert.equal(
        musicControlsHost(document),
        document.getElementById("garden-music-slot"),
      );
      await act(() => root.unmount());
      root = undefined;
      assert.equal(musicControlsHost(document), null);
    }
    assert.deepEqual(errors, []);
  } finally {
    if (root) await act(() => root.unmount());
    await window.happyDOM.close();
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
