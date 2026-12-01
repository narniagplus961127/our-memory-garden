import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { useMenuHistory } from "../../src/components/use-menu-history.ts";

for (const order of ["router-first", "menu-first"]) {
  test(`menu link survives route restoration with ${order} listeners`, async () => {
    const window = new Window({ url: "https://garden.test/" });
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
    const container = window.document.createElement("div");
    window.document.body.append(container);
    const root = createRoot(container);
    let menu;
    function Probe() {
      menu = useMenuHistory();
      return null;
    }
    let routedPath = "/";
    const operations = [];
    // The App Router restores the traversed-to route on popstate. A navigation
    // requested before this handler is overwritten without a console error.
    const restoreRoute = () => {
      operations.push("restore");
      routedPath = window.location.pathname;
    };
    try {
      window.history.replaceState({ routerState: "homepage" }, "", "/");
      if (order === "router-first")
        window.addEventListener("popstate", restoreRoute);
      await act(() => root.render(createElement(Probe)));
      if (order === "menu-first")
        window.addEventListener("popstate", restoreRoute);
      await act(() => menu.onOpenChange(true));
      assert.equal(menu.open, true);
      assert.equal(window.history.state.routerState, "homepage");
      await act(async () => {
        menu.closeMenu(() => {
          operations.push("navigate");
          routedPath = "/garden";
        });
        menu.closeMenu(() => operations.push("duplicate"));
        await window.happyDOM.waitUntilComplete();
      });
      assert.equal(menu.open, false);
      assert.equal(
        routedPath,
        "/garden",
        `Navigation was overwritten: ${operations.join(" → ")}`,
      );
      assert.deepEqual(operations, ["restore", "navigate"]);
      // Back closes the menu without navigating; Forward can reopen it.
      await act(() => menu.onOpenChange(true));
      await act(async () => {
        window.history.back();
        await window.happyDOM.waitUntilComplete();
      });
      assert.equal(menu.open, false);
      await act(async () => {
        window.history.forward();
        await window.happyDOM.waitUntilComplete();
      });
      assert.equal(menu.open, true);
    } finally {
      await act(() => root.unmount());
      await window.happyDOM.close();
      for (const [key, descriptor] of Object.entries(previous)) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else delete globalThis[key];
      }
    }
  });
}
