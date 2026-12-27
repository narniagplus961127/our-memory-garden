import "../helpers/source-modules.mjs";
import { registerHooks } from "node:module";
import assert from "node:assert/strict";
import test from "node:test";
import { PassThrough } from "node:stream";
import { createElement } from "react";
import { renderToPipeableStream } from "react-dom/server";

registerHooks({
  resolve(specifier, context, next) {
    return next(
      ["next/link", "next/navigation"].includes(specifier)
        ? specifier + ".js"
        : specifier,
      context,
    );
  },
  load(url, context, next) {
    if (url.endsWith("/src/lib/server/photo-grids.ts")) {
      return {
        format: "module",
        shortCircuit: true,
        source:
          "export const readGridBatch = () => globalThis.pendingGridBatch;",
      };
    }
    if (url.endsWith("/src/lib/server/auth.ts")) {
      return {
        format: "module",
        shortCircuit: true,
        source: "export const currentAdministrator = async () => null;",
      };
    }
    if (url.endsWith("/src/lib/server/organization.ts")) {
      return {
        format: "module",
        shortCircuit: true,
        source: "export const gridPages = async () => [];",
      };
    }
    return next(url, context);
  },
});
const { GardenContent } =
  await import("../../src/components/garden-content.tsx");

test(
  "album content streams while a photo collection read is still pending",
  { timeout: 8000 },
  async () => {
    const batch = Promise.withResolvers();
    globalThis.pendingGridBatch = batch.promise;
    const output = new PassThrough();
    const introduction = Promise.withResolvers();
    const ended = Promise.withResolvers();
    output.setEncoding("utf8");
    let html = "";
    output.on("data", (chunk) => {
      html += chunk;
      if (html.includes("Read this before the photos")) introduction.resolve();
    });
    output.on("end", ended.resolve);
    output.on("error", ended.reject);
    const stream = renderToPipeableStream(
      createElement(GardenContent, {
        anonymous: true,
        pageId: "test-page",
        data: {
          root: { props: {} },
          content: [
            {
              type: "Text",
              props: {
                id: "introduction",
                style: "h1",
                text: "Read this before the photos",
              },
            },
            {
              type: "PhotoGrid",
              props: { id: "photos", gridId: "test-grid", gridRevision: 1 },
            },
          ],
        },
      }),
      {
        onShellReady() {
          stream.pipe(output);
        },
        onError(error) {
          introduction.reject(error);
          ended.reject(error);
        },
      },
    );
    try {
      await introduction.promise;
      assert.match(html, /Loading photos/);
      assert.doesNotMatch(html, /aria-label="Photos"/);
      batch.resolve({ photos: [], total: 0, next: null });
      await ended.promise;
      assert.match(html, /aria-label="Photos"/);
    } finally {
      batch.resolve({ photos: [], total: 0, next: null });
      delete globalThis.pendingGridBatch;
      stream.abort();
    }
  },
);
