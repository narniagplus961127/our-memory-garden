import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
const { AdminMobileMenu } =
  await import("../../src/components/admin-mobile-menu.tsx");

test("mobile administration menu exposes state and dismisses by Escape, outside press, link and route", async () => {
  const window = new Window({ url: "https://garden.test/admin" });
  const bindings = {
    window,
    document: window.document,
    Element: window.Element,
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
  const show = (pathname) =>
    act(() =>
      root.render(
        h(
          AdminMobileMenu,
          { pathname },
          h(
            "a",
            { href: "/admin/pages", onClick: (e) => e.preventDefault() },
            "Pages",
          ),
        ),
      ),
    );
  async function open() {
    await act(() => {
      host.querySelector("details").open = true;
      host.querySelector("details").dispatchEvent(new window.Event("toggle"));
    });
  }
  try {
    await show("/admin");
    const details = host.querySelector("details"),
      summary = host.querySelector("summary"),
      link = host.querySelector("a");
    assert.equal(summary.getAttribute("role"), "button");
    assert.equal(
      summary.getAttribute("aria-controls"),
      host.querySelector("nav").id,
    );
    assert.equal(summary.getAttribute("aria-expanded"), "false");
    await open();
    assert.equal(summary.getAttribute("aria-expanded"), "true");
    link.focus();
    await act(() =>
      link.dispatchEvent(
        new window.KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    assert.equal(details.open, false);
    assert.equal(document.activeElement, summary);
    assert.equal(summary.getAttribute("aria-expanded"), "false");
    await open();
    await act(() =>
      document.body.dispatchEvent(
        new window.PointerEvent("pointerdown", { bubbles: true }),
      ),
    );
    assert.equal(details.open, false);
    await open();
    await act(() => link.click());
    assert.equal(details.open, false);
    await open();
    await show("/admin/pages");
    assert.equal(details.open, false);
    assert.equal(summary.getAttribute("aria-expanded"), "false");
  } finally {
    await act(() => root.unmount());
    await window.happyDOM.close();
    for (const [key, value] of previous) {
      if (value) Object.defineProperty(globalThis, key, value);
      else delete globalThis[key];
    }
  }
});
