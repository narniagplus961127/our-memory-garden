import "../helpers/source-modules.mjs";
import { registerHooks } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";

globalThis.__musicFixture = { pathname: "/", router: { push() {} } };
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/navigation")
      return { url: "test:music-navigation", shortCircuit: true };
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url === "test:music-navigation")
      return {
        format: "module",
        shortCircuit: true,
        source: `export const usePathname = () => globalThis.__musicFixture.pathname;
          export const useRouter = () => globalThis.__musicFixture.router;`,
      };
    return next(url, context);
  },
});
const { GardenMusic } = await import("../../src/components/garden-music.tsx");

test("the player retries policy blocking, keeps the same audio across public pages and respects pause on reopening", async () => {
  const window = new Window({ url: "https://garden.test/" });
  const globals = new Map();
  let fetches = 0;
  for (const [key, value] of Object.entries({
    window,
    document: window.document,
    localStorage: window.localStorage,
    MutationObserver: window.MutationObserver,
    Element: window.Element,
    location: window.location,
    IS_REACT_ACT_ENVIRONMENT: true,
    fetch: async () => {
      fetches++;
      return Response.json({
        enabled: true,
        title: "Our song",
        volume: 0.2,
        trackId: "our-song",
        version: 1,
      });
    },
  })) {
    globals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true });
  }
  const captures = new Map();
  const add = document.addEventListener.bind(document);
  const remove = document.removeEventListener.bind(document);
  document.addEventListener = (type, handler, options) => {
    if (options === true || options?.capture) captures.set(type, handler);
    add(type, handler, options);
  };
  document.removeEventListener = (type, handler, options) => {
    if (captures.get(type) === handler) captures.delete(type);
    remove(type, handler, options);
  };
  let attempts = 0;
  const playing = new WeakSet();
  Object.defineProperty(window.HTMLMediaElement.prototype, "paused", {
    get() {
      return !playing.has(this);
    },
  });
  window.HTMLMediaElement.prototype.play = async function () {
    attempts++;
    if (attempts === 1)
      throw new DOMException("Tap required", "NotAllowedError");
    playing.add(this);
    this.dispatchEvent(new window.Event("play"));
  };
  window.HTMLMediaElement.prototype.pause = function () {
    playing.delete(this);
    this.dispatchEvent(new window.Event("pause"));
  };
  localStorage.setItem("garden-music-v1", JSON.stringify({ volume: 0.35 }));
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(() => root.render(h(GardenMusic)));
    assert.equal(attempts, 1);
    const audio = host.querySelector("audio");
    assert.equal(audio.getAttribute("preload"), "none");
    assert.equal(audio.volume, 0.35);
    assert.equal(host.querySelector('[role="status"]'), null);
    await act(() => captures.get("click")({ type: "click", isTrusted: true }));
    assert.equal(attempts, 2);
    assert.equal(audio.paused, false);
    assert.equal(captures.size, 0);
    audio.currentTime = 42;
    globalThis.__musicFixture.pathname = "/garden/a-memory";
    await act(() => root.render(h(GardenMusic)));
    assert.equal(host.querySelector("audio"), audio);
    assert.equal(audio.currentTime, 42);
    assert.equal(audio.paused, false);
    assert.equal(attempts, 2);
    assert.equal(fetches, 1);

    // The same persisted choice written by Pause music must also apply when
    // returning from admin or reopening the site, before audio is downloaded.
    localStorage.setItem("garden-music-v1", JSON.stringify({ paused: true }));
    globalThis.__musicFixture.pathname = "/admin";
    await act(() => root.render(h(GardenMusic)));
    assert.equal(host.querySelector("audio"), null);
    globalThis.__musicFixture.pathname = "/garden";
    await act(() => root.render(h(GardenMusic)));
    assert.equal(host.querySelector("audio").getAttribute("src"), null);
    assert.equal(attempts, 2);
    assert.equal(captures.size, 0);
  } finally {
    await act(() => root.unmount());
    assert.equal(captures.size, 0);
    window.happyDOM.abort();
    for (const [key, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
    delete globalThis.__musicFixture;
  }
});
