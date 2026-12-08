import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Window } from "happy-dom";
const { PublicContentFrame } =
  await import("../../src/components/public-content-frame.tsx");
const { PublicPageSkeleton } =
  await import("../../src/components/loading-skeletons.tsx");

test("cold-page shell reserves space and withholds footer until real content is ready", async () => {
  const window = new Window();
  const document = window.document;
  const style = document.createElement("style");
  // Tailwind consumes this build-only import; the browser receives the rules below it.
  style.textContent = readFileSync(
    new URL("../../src/app/globals.css", import.meta.url),
    "utf8",
  ).replace(/^@import[^\n]+\n/, "");
  document.head.append(style);
  function render(content) {
    document.body.innerHTML = renderToStaticMarkup(
      h(
        "div",
        { className: "public-site" },
        h("header", { className: "public-header" }, "Garden"),
        h(PublicContentFrame, null, content),
        h("footer", { className: "garden-footer" }, "Our Memory Garden"),
      ),
    );
    return {
      footer: window.getComputedStyle(document.querySelector("footer")),
      loading: window.getComputedStyle(
        document.querySelector('[role="status"]'),
      ),
    };
  }
  try {
    let state = render(null);
    assert.equal(
      state.footer.visibility,
      "hidden",
      "footer must not flash beside an empty route slot",
    );
    assert.equal(state.loading.display, "grid");
    assert.equal(
      window.getComputedStyle(document.querySelector(".public-site")).display,
      "flex",
    );
    assert.equal(
      window.getComputedStyle(document.querySelector(".public-route-content"))
        .flexGrow,
      "1",
    );
    state = render(
      h("div", { hidden: true }, h("main", null, "Uncommitted stream content")),
    );
    assert.equal(state.footer.visibility, "hidden");
    assert.equal(state.loading.display, "grid");
    state = render(h("main", { hidden: true }, "Hidden page"));
    assert.equal(state.footer.visibility, "hidden");
    state = render(h(PublicPageSkeleton));
    assert.equal(
      state.footer.visibility,
      "hidden",
      "a content skeleton is not a ready page",
    );
    assert.equal(
      state.loading.display,
      "none",
      "the skeleton supplies its own loading status",
    );
    state = render(h("main", null, "Ready memory"));
    assert.equal(state.footer.visibility, "visible");
    assert.equal(state.loading.display, "none");
  } finally {
    await window.happyDOM.close();
  }
});
