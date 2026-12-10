import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
const { LiveCountUp } = await import("../../src/components/live-count-up.tsx");

test("the together timer sleeps in hidden tabs and resumes with current time", async () => {
  const window = new Window();
  let hidden = false;
  let now = Date.parse("2026-12-10T04:30:12Z");
  Object.defineProperty(window.document, "hidden", { get: () => hidden });
  const running = new Set();
  const schedule = globalThis.setTimeout;
  const cancel = globalThis.clearTimeout;
  const previousNow = Date.now;
  const bindings = {
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
    setTimeout: (callback, delay, ...args) => {
      const timer = schedule(() => {
        running.delete(timer);
        callback(...args);
      }, delay);
      running.add(timer);
      return timer;
    },
    clearTimeout: (timer) => {
      running.delete(timer);
      cancel(timer);
    },
  };
  const previous = new Map(
    Object.keys(bindings).map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  );
  for (const [key, value] of Object.entries(bindings))
    Object.defineProperty(globalThis, key, { value, configurable: true });
  Date.now = () => now;
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const seconds = () =>
    host
      .querySelector(".count-up-clock .count-up-unit:last-child .sr-only")
      .textContent.trim();
  try {
    await act(() =>
      root.render(
        h(LiveCountUp, { startDate: "2022-05-02", countLanguage: "en" }),
      ),
    );
    assert.equal(seconds(), "12");
    assert.equal(running.size, 1);
    hidden = true;
    await act(() =>
      document.dispatchEvent(new window.Event("visibilitychange")),
    );
    assert.equal(
      running.size,
      0,
      "hidden tabs should not keep scheduling count-up updates",
    );
    now += 10000;
    hidden = false;
    await act(() =>
      document.dispatchEvent(new window.Event("visibilitychange")),
    );
    assert.equal(
      seconds(),
      "22",
      "resuming must use current time rather than replay missed ticks",
    );
    assert.equal(running.size, 1, "resuming schedules only one timer");
    await act(() =>
      document.dispatchEvent(new window.Event("visibilitychange")),
    );
    assert.equal(
      running.size,
      1,
      "repeated visibility notifications must not stack timers",
    );
    await act(() => root.render(null));
    assert.equal(running.size, 0);
    hidden = true;
    await act(() => root.render(h(LiveCountUp, { startDate: "2022-05-02" })));
    assert.equal(
      running.size,
      0,
      "mounting in a background tab should not start ticking",
    );
    hidden = false;
    await act(() =>
      document.dispatchEvent(new window.Event("visibilitychange")),
    );
    assert.equal(running.size, 1);
  } finally {
    await act(() => root.unmount());
    assert.equal(running.size, 0);
    Date.now = previousNow;
    await window.happyDOM.close();
    for (const [key, value] of previous) {
      if (value) Object.defineProperty(globalThis, key, value);
      else delete globalThis[key];
    }
  }
});
