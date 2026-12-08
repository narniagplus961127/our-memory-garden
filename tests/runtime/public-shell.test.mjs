import "../helpers/source-modules.mjs";
import { registerHooks } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/navigation")
      return {
        url:
          "data:text/javascript," +
          encodeURIComponent(`
        export function usePathname() { return globalThis.__gardenNavigationTest.pathname; }
        export function useRouter() { return { push: path => globalThis.__gardenNavigationTest.pushes.push(path) }; }
      `),
        shortCircuit: true,
      };
    return next(specifier, context);
  },
});
const { PublicPageProvider, PublicPageIdentity, usePublicPageId } =
  await import("../../src/components/public-page-context.tsx");
const { publicLinkDestination } =
  await import("../../src/lib/public-navigation.ts");

test("public shell nodes persist while current-page editing follows navigation", async () => {
  const window = new Window({ url: "https://garden.test/" });
  const bindings = {
    window,
    document: window.document,
    Element: window.Element,
    IS_REACT_ACT_ENVIRONMENT: true,
    __gardenNavigationTest: { pathname: "/", pushes: [] },
  };
  const previous = new Map(
    Object.keys(bindings).map((key) => [
      key,
      Object.getOwnPropertyDescriptor(globalThis, key),
    ]),
  );
  for (const [key, value] of Object.entries(bindings))
    Object.defineProperty(globalThis, key, { value, configurable: true });
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const seen = [];
  function Header() {
    const id = usePublicPageId();
    seen.push(id);
    return h(
      "header",
      null,
      id ? h("a", { href: "/admin/pages/" + id }, "Edit this page") : "Garden",
    );
  }
  async function navigate(pathname, pageId) {
    bindings.__gardenNavigationTest.pathname = pathname;
    await act(() =>
      root.render(
        h(
          PublicPageProvider,
          null,
          h(Header, { key: "header" }),
          h(PublicPageIdentity, { key: pathname, pageId }),
          h(
            "main",
            { key: "main" },
            h("a", { href: "/p/event" }, h("span", null, "Event")),
          ),
          h("footer", { key: "footer" }, "Our Memory Garden"),
        ),
      ),
    );
  }
  try {
    await navigate("/", "home");
    const header = container.querySelector("header"),
      footer = container.querySelector("footer");
    assert.ok(header.querySelector('[href="/admin/pages/home"]'));
    seen.length = 0;
    await navigate("/garden/event", "event");
    assert.equal(container.querySelector("header"), header);
    assert.equal(container.querySelector("footer"), footer);
    assert.ok(header.querySelector('[href="/admin/pages/event"]'));
    assert.ok(
      !seen.includes("home"),
      "new route must never expose the previous edit target",
    );
    await navigate("/category/anniversary");
    assert.equal(header.querySelector("a"), null);
    const click = new window.MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      button: 0,
    });
    await act(() => container.querySelector("main span").dispatchEvent(click));
    assert.equal(click.defaultPrevented, true);
    assert.deepEqual(bindings.__gardenNavigationTest.pushes, ["/p/event"]);
  } finally {
    await act(() => root.unmount());
    await window.happyDOM.close();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test("public links preserve native modified, anchor, download and external actions", () => {
  const window = new Window({ url: "https://garden.test/garden" });
  const link = window.document.createElement("a");
  const click = {
    button: 0,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    defaultPrevented: false,
  };
  link.href = "/garden/memory?year=2024#photos";
  assert.equal(
    publicLinkDestination(link, click, window.location.href),
    "/garden/memory?year=2024#photos",
  );
  for (const modifier of [
    "ctrlKey",
    "metaKey",
    "shiftKey",
    "altKey",
    "defaultPrevented",
  ])
    assert.equal(
      publicLinkDestination(
        link,
        { ...click, [modifier]: true },
        window.location.href,
      ),
      undefined,
    );
  link.target = "_blank";
  assert.equal(
    publicLinkDestination(link, click, window.location.href),
    undefined,
  );
  link.target = "";
  link.download = "memory.json";
  assert.equal(
    publicLinkDestination(link, click, window.location.href),
    undefined,
  );
  link.removeAttribute("download");
  for (const href of [
    "#photos",
    "https://example.com/",
    "/admin",
    "/api/media/123/display",
    "mailto:hello@example.com",
  ]) {
    link.href = href;
    assert.equal(
      publicLinkDestination(link, click, window.location.href),
      undefined,
      href,
    );
  }
  window.happyDOM.close();
});
