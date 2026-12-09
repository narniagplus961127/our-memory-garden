import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
const { EditorFrame } = await import("../../src/components/editor-frame.tsx");

test("editor frame observes its root before the body exists and sizes late content", async () => {
  const outer = new Window({ url: "https://garden.test/admin" });
  const inner = new Window({ url: "https://garden.test/preview" });
  inner.document.body.remove();
  const frame = outer.document.createElement("iframe");
  let disconnected = false;
  class ResizeObserver {
    observe() {}
    disconnect() {
      disconnected = true;
    }
  }
  const bindings = {
    window: outer,
    document: outer.document,
    getComputedStyle: outer.getComputedStyle.bind(outer),
    MutationObserver: inner.MutationObserver,
    ResizeObserver,
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = new Map(
    Object.keys(bindings).map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  );
  for (const [key, value] of Object.entries(bindings))
    Object.defineProperty(globalThis, key, { value, configurable: true });
  // The real iframe document can have html before body during initialization.
  const frameDocument = {
    defaultView: { frameElement: frame },
    documentElement: inner.document.documentElement,
    get body() {
      return inner.document.body;
    },
    querySelector: inner.document.querySelector.bind(inner.document),
  };
  const host = outer.document.createElement("div");
  outer.document.body.append(host);
  const root = createRoot(host);
  try {
    await act(() =>
      root.render(
        h(EditorFrame, { document: frameDocument }, h("p", null, "Preview")),
      ),
    );
    await act(async () => {
      const body = inner.document.createElement("body");
      const content = inner.document.createElement("div");
      content.className = "garden-document";
      content.getBoundingClientRect = () => ({ height: 900 });
      body.append(content);
      inner.document.documentElement.append(body);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    assert.equal(frame.style.height, "948px");
    await act(() => root.unmount());
    assert.equal(disconnected, true);
  } finally {
    await outer.happyDOM.close();
    await inner.happyDOM.close();
    for (const [key, value] of previous) {
      if (value) Object.defineProperty(globalThis, key, value);
      else delete globalThis[key];
    }
  }
});
