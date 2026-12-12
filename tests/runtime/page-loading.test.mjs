import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { pageLoadingShape } from "../../src/lib/page-loading.ts";
const { PublicPageSkeleton } =
  await import("../../src/components/loading-skeletons.tsx");

test("page loading follows leading cover width, crop height and title visibility", () => {
  const data = {
    root: { props: { showTitle: false } },
    content: [
      {
        type: "Section",
        props: {
          id: "hero",
          width: "full",
          content: [
            {
              type: "Image",
              props: {
                id: "cover",
                width: "full",
                fit: "cover",
                imageMaxHeight: 640,
              },
            },
          ],
        },
      },
    ],
  };
  const shape = pageLoadingShape(data);
  assert.deepEqual(shape, {
    showTitle: false,
    cover: { fullWidth: true, maxHeight: 640 },
  });
  const html = renderToStaticMarkup(h(PublicPageSkeleton, { shape }));
  assert.ok(html.includes("--cover-max-height:640px"));
  assert.ok(html.includes('id="main-content" tabindex="-1"'));
  data.content[0].props.width = "container";
  assert.equal(pageLoadingShape(data).cover.fullWidth, false);
  data.content[0].props.content[0].props.fit = "contain";
  assert.equal(pageLoadingShape(data).cover, undefined);
  assert.deepEqual(pageLoadingShape({ root: { props: {} }, content: [] }), {
    showTitle: true,
  });
});
