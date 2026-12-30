import "../helpers/source-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { createElement as h } from "react";
import { renderToPipeableStream } from "react-dom/server";
import { PassThrough } from "node:stream";
import { registerHooks } from "node:module";
import { parse } from "parse5";
import { Render } from "@puckeditor/core/rsc";
registerHooks({
  resolve(specifier, context, next) {
    return next(
      ["next/link", "next/navigation"].includes(specifier)
        ? specifier + ".js"
        : specifier,
      context,
    );
  },
});
const { gardenPublicConfig } =
  await import("../../src/components/garden-public-config.tsx");
const { gardenConfig } = await import("../../src/components/garden-blocks.tsx");
const { leadingPagePhoto } =
  await import("../../src/lib/page-image-priority.ts");

const image = (id, photoId) => ({
  type: "Image",
  props: {
    id,
    photoId,
    alt: "Garden photo",
    captionRich: "<p>Our day</p>",
    width: "full",
    fit: "cover",
    focalPoint: { x: 30, y: 45, mobile: { x: 40, y: 50 } },
    imageMaxHeight: 640,
  },
});
export const data = {
  root: { props: { showTitle: false } },
  content: [
    {
      type: "Section",
      props: {
        id: "section",
        width: "full",
        background: "transparent",
        contentBackground: { mode: "none" },
        paddingSides: { top: 0, bottom: 24 },
        columnAlignment: "center",
        content: [
          image("hero", "70b8eb84-c594-41da-8dc2-3ac6ea1a7dad"),
          {
            type: "Text",
            props: {
              id: "text",
              text: "Our day",
              style: "p",
              align: "center",
              mobileAlign: "center",
              textRich:
                '<p style="text-align: center; line-height: 1.5"><span style="color: #355641; font-size: 24px">Our day</span> <time datetime="2022-05-02">02 MAY 2022</time></p>',
            },
          },
          {
            type: "Columns",
            props: {
              id: "columns",
              count: 2,
              ratio: "wide-left",
              left: [image("second", "c50f25d3-eefa-4dfb-b61d-a06ea971f12b")],
              right: [
                {
                  type: "Button",
                  props: {
                    id: "button",
                    label: "Garden",
                    labelRich: "<p>Garden</p>",
                    destination: { kind: "system", page: "garden" },
                  },
                },
              ],
            },
          },
          {
            type: "PhotoGrid",
            props: {
              id: "grid",
              maxColumns: 3,
              photoGap: 16,
              initialPhotos: { photos: [], total: 0, next: null },
            },
          },
          {
            type: "PhotoSwiper",
            props: {
              id: "photos",
              swiperDesktop: 3,
              swiperMobile: 1,
              swiperShape: "portrait",
              initialPhotos: { photos: [], total: 0, next: null },
            },
          },
          {
            type: "Swiper",
            props: {
              id: "swiper",
              slidesPerView: 2,
              mobileSlidesPerView: 1,
              content: [
                {
                  type: "Divider",
                  props: { id: "divider", dividerIcon: "heart" },
                },
              ],
            },
          },
        ],
      },
    },
  ],
};

export function render(config, page = data) {
  return new Promise((resolve, reject) => {
    const output = new PassThrough();
    const chunks = [];
    output.on("data", (chunk) => chunks.push(chunk));
    output.on("end", () => resolve(Buffer.concat(chunks).toString()));
    const stream = renderToPipeableStream(
      h("html", null, h("body", null, h(Render, { config, data: page }))),
      {
        onAllReady() {
          stream.pipe(output);
        },
        onError: reject,
      },
    );
  });
}
function elements(html, tag) {
  const found = [];
  function visit(n) {
    if (n.tagName === tag)
      found.push(Object.fromEntries(n.attrs.map((a) => [a.name, a.value])));
    for (const c of n.childNodes || []) visit(c);
  }
  visit(parse(html));
  return found;
}

test("public rendering preserves editor markup, rich text, slots and photo settings", async () => {
  const publicConfig = gardenPublicConfig();
  // The editor uses an editable page-date token; public content uses resolved time elements.
  const comparableEditor = {
    ...gardenConfig,
    components: {
      ...gardenConfig.components,
      Text: {
        ...gardenConfig.components.Text,
        fields: publicConfig.components.Text.fields,
      },
    },
  };
  const before = await render(comparableEditor);
  const after = await render(publicConfig);
  // Lazy photo boundaries change React's comments and opaque useId prefixes,
  // but must preserve rendered elements, photo settings and ID associations.
  const comparable = (html) => {
    const ids = new Map();
    return html
      .replace(/<!--\/?\$[?!]?-->/g, "")
      .replace(/_R_[a-zA-Z0-9_]+_/g, (id) => {
        if (!ids.has(id)) ids.set(id, "generated-" + ids.size);
        return ids.get(id);
      });
  };
  assert.equal(comparable(after), comparable(before));
  assert.match(after, /datetime="2022-05-02"/);
  assert.match(after, /font-size: 24px/);
  assert.match(after, /garden-columns-wide-left/);
  assert.match(after, /garden-swiper-track/);
  assert.match(after, /--image-mobile-position:40% 50%/);
});

test("only the leading image is eager, high priority and responsively preloaded", async () => {
  const leading = leadingPagePhoto(data);
  assert.equal(leading.blockId, "hero");
  const html = await render(
    gardenPublicConfig(leading.blockId, leading.sectionIds),
  );
  const photos = elements(html, "img").filter((i) =>
    i.src?.startsWith("/api/media/"),
  );
  assert.equal(photos[0].loading, "eager");
  assert.equal(photos[0].fetchPriority ?? photos[0].fetchpriority, "high");
  assert.equal(photos[0].sizes, "100vw");
  assert.equal(photos[1].loading, "lazy");
  assert.equal(photos[1].fetchpriority, undefined);
  assert.equal(
    elements(html, "section").find((i) => i.class?.includes("garden-section"))[
      "data-animation"
    ],
    "none",
  );
  const preload = elements(html, "link").find(
    (i) => i.as === "image" && i.imagesrcset?.includes(leading.photoId),
  );
  assert.equal(preload.imagesizes, photos[0].sizes);
  assert.equal(preload.imagesrcset, photos[0].srcset);
  assert.equal(
    leadingPagePhoto({
      ...data,
      content: [data.content[0].props.content[1], data.content[0]],
    }),
    undefined,
  );
});

test("the homepage action appears once, immediately after its intro block", async () => {
  const link = h(
    "a",
    { href: "/garden", className: "home-browse-action" },
    "Browse memories",
  );
  const html = await render(
    gardenPublicConfig(undefined, [], {
      introAction: {
        blockId: "text",
        content: link,
      },
    }),
  );
  assert.equal((html.match(/home-browse-action/g) ?? []).length, 1);
  assert.ok(html.indexOf("02 MAY 2022") < html.indexOf("home-browse-action"));
  assert.ok(
    html.indexOf("home-browse-action") <
      html.indexOf("garden-columns-wide-left"),
  );
});
