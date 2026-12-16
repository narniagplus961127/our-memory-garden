import "../helpers/source-modules.mjs";
import { registerHooks } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { registerUploadActivity } from "../../src/lib/upload-activity.ts";

const queue = {
  unfinished: 0,
  stops: [],
  getSnapshot() {
    return this;
  },
  stop(id) {
    this.stops.push(id);
  },
};
const music = {
  busy: false,
  canRetry: false,
  stops: [],
  getSnapshot() {
    return this;
  },
  stop(id) {
    this.stops.push(id);
  },
};
const cleanup = [];
globalThis.__signOutFixture = { queue, music, cleanup };
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/navigation")
      return { url: "test:pathname", shortCircuit: true };
    return next(specifier, context);
  },
  load(url, context, next) {
    const stubs = {
      "test:pathname":
        'export const usePathname = () => globalThis.__signOutFixture.pathname ?? "/";',
      "/src/lib/editor-recovery.ts":
        "export const signOutEditors = id => globalThis.__signOutFixture.cleanup.push(id);",
    };
    for (const [suffix, source] of Object.entries(stubs))
      if (url.endsWith(suffix))
        return { format: "module", source, shortCircuit: true };
    return next(url, context);
  },
});
const { WebsiteNavigation } =
  await import("../../src/components/website-navigation.tsx");
const { useAdministratorSignOut } =
  await import("../../src/components/use-administrator-sign-out.ts");

test("front menu has title-case account destinations and sign out only for administrators", () => {
  const visitor = renderToStaticMarkup(h(WebsiteNavigation, { items: [] }));
  assert.match(visitor, /Admin Sign In/);
  assert.match(visitor, /href="\/login"/);
  assert.doesNotMatch(visitor, /Sign Out/);
  const administrator = renderToStaticMarkup(
    h(WebsiteNavigation, {
      items: [],
      administrator: true,
      accountId: "owner",
    }),
  );
  assert.match(administrator, /Dashboard/);
  assert.match(administrator, /href="\/admin"/);
  assert.match(
    administrator,
    /<button[^>]*public-menu-sign-out[^>]*>.*Sign Out/,
  );
});

test("menu marks an enclosing section without claiming it is the current page", () => {
  globalThis.__signOutFixture.pathname = "/garden/our-memory";
  const window = new Window();
  try {
    window.document.body.innerHTML = renderToStaticMarkup(
      h(WebsiteNavigation, {
        items: [
          { id: "home", parentId: null, label: "Home", href: "/" },
          { id: "garden", parentId: null, label: "Garden", href: "/garden" },
          {
            id: "other",
            parentId: null,
            label: "External",
            href: "https://example.com/garden",
          },
        ],
      }),
    );
    assert.equal(
      window.document
        .querySelector('[data-active-section="true"]')
        ?.getAttribute("href"),
      "/garden",
    );
    assert.equal(
      window.document.querySelectorAll('[data-active-section="true"]').length,
      1,
    );
    assert.equal(window.document.querySelector('[aria-current="page"]'), null);
  } finally {
    delete globalThis.__signOutFixture.pathname;
    window.happyDOM.abort();
  }
});

test("nested current destination highlights its ancestor and keeps exact current-page semantics", () => {
  globalThis.__signOutFixture.pathname = "/category/anniversary";
  const window = new Window();
  try {
    window.document.body.innerHTML = renderToStaticMarkup(
      h(WebsiteNavigation, {
        items: [
          {
            id: "events",
            parentId: null,
            label: "Events",
            href: "/category/events",
          },
          {
            id: "anniversary",
            parentId: "events",
            label: "Anniversary",
            href: "/category/anniversary",
          },
        ],
      }),
    );
    assert.equal(
      window.document
        .querySelector('[data-current-ancestor="true"] > a')
        ?.getAttribute("href"),
      "/category/events",
    );
    assert.equal(
      window.document
        .querySelector('[aria-current="page"]')
        ?.getAttribute("href"),
      "/category/anniversary",
    );
  } finally {
    delete globalThis.__signOutFixture.pathname;
    window.happyDOM.abort();
  }
});

test("shared sign out always confirms, cancels safely, and retries failures", async () => {
  const dom = new Window({ url: "https://garden.test/" });
  const previous = new Map(
    ["window", "document", "IS_REACT_ACT_ENVIRONMENT", "fetch"].map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  );
  let destination,
    requests = 0,
    succeeds = false;
  Object.defineProperty(dom.location, "assign", {
    value: (value) => (destination = value),
    configurable: true,
  });
  for (const [key, value] of Object.entries({
    window: dom,
    document: dom.document,
    IS_REACT_ACT_ENVIRONMENT: true,
    fetch: async () => {
      requests++;
      return { ok: succeeds };
    },
  }))
    Object.defineProperty(globalThis, key, { value, configurable: true });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  registerUploadActivity("photo", {
    hasUnfinished: () => Boolean(queue.unfinished),
    stop: (id) => queue.stop(id),
  });
  registerUploadActivity("music", {
    hasUnfinished: () => music.busy || music.canRetry,
    stop: (id) => music.stop(id),
  });
  let action;
  function Harness() {
    action = useAdministratorSignOut("owner");
    return null;
  }
  try {
    await act(() => root.render(h(Harness)));
    await act(() => action.request());
    assert.equal(action.confirming, true);
    assert.equal(action.hasUnfinishedUploads, false);
    assert.equal(requests, 0);
    await act(() => action.cancel());
    assert.equal(action.confirming, false);
    assert.equal(queue.stops.length, 0);
    assert.equal(music.stops.length, 0);
    queue.unfinished = 2;
    await act(() => action.request());
    assert.equal(action.confirming, true);
    assert.equal(action.hasUnfinishedUploads, true);
    assert.equal(requests, 0);
    await act(() => action.cancel());
    assert.equal(action.confirming, false);
    assert.equal(queue.stops.length, 0);
    queue.unfinished = 0;
    music.canRetry = true;
    await act(() => action.request());
    assert.equal(action.confirming, true);
    assert.equal(action.hasUnfinishedUploads, true);
    await act(() => action.confirm());
    assert.equal(action.busy, false);
    assert.match(action.error, /Could not sign out/);
    assert.equal(cleanup.length, 0);
    assert.equal(destination, undefined);
    music.canRetry = false;
    succeeds = true;
    await act(() => action.request());
    assert.equal(action.confirming, true);
    assert.equal(action.hasUnfinishedUploads, false);
    assert.equal(requests, 1);
    await act(() => action.confirm());
    assert.deepEqual(cleanup, ["owner"]);
    assert.equal(destination, "/login");
    assert.equal(requests, 2);
    assert.deepEqual(queue.stops, ["owner", "owner"]);
    assert.deepEqual(music.stops, ["owner", "owner"]);
  } finally {
    await act(() => root.unmount());
    await dom.happyDOM.close();
    for (const [key, value] of previous) {
      if (value) Object.defineProperty(globalThis, key, value);
      else delete globalThis[key];
    }
  }
});
