import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import { createElement as h } from "react";
import { renderToPipeableStream } from "react-dom/server";
import { Window } from "happy-dom";
const { PublicLoadingBoundary } =
  await import("../../src/components/public-loading-boundary.tsx");

for (const variant of ["page", "collection", "category", "auth"]) {
  test(`${variant} loading keeps the real shell outside pending content`, async () => {
    let ready = false;
    let release;
    const pending = new Promise((resolve) => (release = resolve));
    function Content() {
      if (!ready) throw pending;
      return h("main", null, "Loaded memory");
    }
    const output = new PassThrough();
    let html = "";
    let firstChunk;
    const shell = new Promise((resolve) => (firstChunk = resolve));
    output.on("data", (chunk) => {
      html += chunk.toString();
      firstChunk(html);
    });
    const finished = new Promise((resolve, reject) => {
      output.on("end", resolve);
      output.on("error", reject);
    });
    const errors = [];
    const rendered = renderToPipeableStream(
      h(
        "html",
        null,
        h(
          "body",
          null,
          h(
            PublicLoadingBoundary,
            {
              variant,
              header: h(
                "header",
                null,
                h("a", { href: "/" }, "Our Memory Garden"),
              ),
              footer: h("footer", null, "Our Memory Garden"),
            },
            h(Content),
          ),
        ),
      ),
      {
        bootstrapScripts: ["/test-runtime.js"],
        onShellReady: () => rendered.pipe(output),
        onError: (error) => {
          errors.push(error);
        },
      },
    );
    const timer = setTimeout(() => rendered.abort(), 1000);
    const window = new Window();
    try {
      window.document.body.innerHTML = await shell;
      const document = window.document;
      assert.equal(document.querySelectorAll("header").length, 1);
      assert.equal(document.querySelectorAll("footer").length, 1);
      const loading = document.querySelector('[role="status"]');
      assert.ok(loading, "pending content still has accessible feedback");
      assert.equal(loading.querySelector(".public-header,header,footer"), null);
      assert.ok(
        document.querySelector("main"),
        "loading retains the main landmark",
      );
      assert.equal(document.querySelector("main").id, "main-content");
      assert.equal(
        document.querySelector("main").getAttribute("tabindex"),
        "-1",
      );
      assert.equal(
        document.querySelectorAll(".garden-filter-field").length,
        variant === "collection" ? 3 : 0,
      );
      ready = true;
      release();
      await finished;
      assert.ok(html.includes("Loaded memory"));
      assert.deepEqual(errors, []);
    } finally {
      clearTimeout(timer);
      rendered.abort();
      await window.happyDOM.close();
    }
  });
}
