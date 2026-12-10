import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
const { AnimatedBlock } =
  await import("../../src/components/animated-block.tsx");

test("page arrivals are immediate while offscreen reveals remain opt-in and clean up", async () => {
  const window = new Window();
  const observers = [];
  let reduced = false;
  const motionListeners = new Set();
  window.matchMedia = () => ({
    get matches() {
      return reduced;
    },
    addEventListener: (_, listener) => motionListeners.add(listener),
    removeEventListener: (_, listener) => motionListeners.delete(listener),
  });
  window.HTMLElement.prototype.getBoundingClientRect = function () {
    const top = this.dataset.position === "below" ? 2000 : 20;
    return {
      top,
      bottom: top + 200,
      left: 0,
      right: 300,
      width: 300,
      height: 200,
    };
  };
  class Observer {
    constructor(callback) {
      this.callback = callback;
      observers.push(this);
    }
    observe(element) {
      this.element = element;
      (this.elements ??= new Set()).add(element);
    }
    unobserve(element) {
      this.elements.delete(element);
    }
    disconnect() {
      this.disconnected = true;
    }
  }
  window.IntersectionObserver = Observer;
  const bindings = {
    window,
    document: window.document,
    IntersectionObserver: Observer,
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
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const show = (key, position = "visible", animation = "fade-in") =>
    act(() =>
      root.render(
        h(
          AnimatedBlock,
          { key, "data-position": position, animation },
          "Page content",
        ),
      ),
    );
  try {
    await show("home");
    assert.equal(
      host.firstElementChild.dataset.motion,
      undefined,
      "initial content must never receive an arrival animation",
    );
    await show("event");
    assert.equal(
      host.firstElementChild.dataset.motion,
      undefined,
      "navigating to another page must not replay an arrival animation",
    );
    assert.equal(observers.length, 0);
    await show("below", "below");
    assert.equal(host.firstElementChild.dataset.motion, "pending");
    const observer = observers.at(-1);
    await act(() =>
      observer.callback([
        { target: host.firstElementChild, isIntersecting: true },
      ]),
    );
    assert.equal(host.firstElementChild.dataset.motion, "enter");
    assert.equal(observer.disconnected, true);
    await show("below", "below", "none");
    assert.equal(host.firstElementChild.dataset.motion, undefined);
    reduced = true;
    await show("reduced", "below");
    assert.equal(host.firstElementChild.dataset.motion, undefined);
    assert.equal(observers.length, 1);
    reduced = false;
    await act(() =>
      root.render(
        h(
          "div",
          null,
          Array.from({ length: 100 }, (_, key) =>
            h(AnimatedBlock, { key, "data-position": "below" }, "Photo " + key),
          ),
        ),
      ),
    );
    assert.equal(
      observers.length,
      2,
      "100 offscreen photo blocks must share one observer, rather than create 100",
    );
    assert.equal(observers.at(-1).elements.size, 100);
    assert.equal(motionListeners.size, 1);
    const first = host.querySelector('[data-position="below"]');
    await act(() => first.dispatchEvent(new window.FocusEvent("focusin")));
    assert.equal(
      first.dataset.motion,
      undefined,
      "keyboard focus reveals immediately",
    );
    assert.equal(observers.at(-1).elements.size, 99);
    reduced = true;
    await act(() => {
      for (const listener of motionListeners) listener();
    });
    assert.equal(host.querySelectorAll('[data-motion="pending"]').length, 0);
    assert.equal(observers.at(-1).disconnected, true);
    assert.equal(motionListeners.size, 0);
    reduced = false;
    await show("unmount", "below");
    const pending = host.firstElementChild;
    assert.equal(pending.dataset.motion, "pending");
    await act(() => root.render(null));
    assert.equal(pending.dataset.motion, undefined);
    assert.equal(observers.at(-1).disconnected, true);
    assert.equal(motionListeners.size, 0);
  } finally {
    await act(() => root.unmount());
    await window.happyDOM.close();
    for (const [key, value] of previous) {
      if (value) Object.defineProperty(globalThis, key, value);
      else delete globalThis[key];
    }
  }
});
