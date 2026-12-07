import { slotContent, slotNames, type PageBlock } from "./blocks";
import { templatePlaceholders } from "./page-templates";
import type { PageData } from "./pages";
import {
  parseFragment,
  serialize,
  defaultTreeAdapter,
  type DefaultTreeAdapterMap,
} from "parse5";

function headingText(html: string, title: string) {
  const fragment = parseFragment(html);
  type Node = DefaultTreeAdapterMap["node"];
  let heading: DefaultTreeAdapterMap["element"] | undefined;
  function find(node: Node) {
    if ("tagName" in node && node.tagName === "h1" && !heading) heading = node;
    if ("childNodes" in node) node.childNodes.forEach(find);
  }
  find(fragment);
  let written = false;
  function replace(node: Node) {
    if ("nodeName" in node && node.nodeName === "#text" && "value" in node) {
      node.value = written ? "" : title;
      written = true;
    } else if ("childNodes" in node) node.childNodes.forEach(replace);
  }
  const target = heading ?? fragment;
  replace(target);
  if (!written)
    defaultTreeAdapter.appendChild(
      target,
      defaultTreeAdapter.createTextNode(title),
    );
  return serialize(fragment);
}

export type PhotoPageTarget = { id: string; label: string; type: string };
export type PhotoPageChoices = {
  templates: {
    id: string;
    name: string;
    version: number;
    targets: PhotoPageTarget[];
  }[];
  categories: import("./organization").Category[];
};

function walk(blocks: PageBlock[], visit: (block: PageBlock) => void) {
  for (const block of blocks) {
    visit(block);
    for (const slot of slotNames(block.type, block.props.count))
      walk(slotContent(block, slot), visit);
  }
}

function insertAfter(
  blocks: PageBlock[],
  anchor: PageBlock,
  next: PageBlock,
): boolean {
  const index = blocks.indexOf(anchor);
  if (index >= 0) {
    blocks.splice(index + 1, 0, next);
    return true;
  }
  return blocks.some((block) =>
    slotNames(block.type, block.props.count).some((slot) =>
      insertAfter(slotContent(block, slot), anchor, next),
    ),
  );
}

export function photoPageTargets(data: PageData): PhotoPageTarget[] {
  const targets: PhotoPageTarget[] = [];
  walk(data.content, (block) => {
    if (block.type === "PhotoGrid" || block.type === "PhotoSwiper") {
      const name = block.type === "PhotoGrid" ? "Photo Grid" : "Photo Swiper";
      targets.push({
        id: block.props.id,
        label: `${name} ${targets.length + 1}`,
        type: block.type,
      });
    }
  });
  return targets;
}

// Work only on a placeholder copy. Existing pages and saved templates retain
// their photos, IDs and settings. The returned target ID belongs to the copy.
export function preparePhotoPage(
  source: PageData,
  input: {
    title: string;
    coverPhotoId: string;
    hasDate: boolean;
    targetBlockId: string;
  },
) {
  let targetId = "";
  const layout: PageData = source.content.length
    ? source
    : {
        root: source.root,
        content: [
          {
            type: "Section",
            props: {
              id: "memory-banner",
              width: "full",
              background: "transparent",
              padding: 0,
              content: [
                {
                  type: "Image",
                  props: {
                    id: "memory-cover",
                    width: "full",
                    fit: "cover",
                    imageMaxHeight: 640,
                    alt: "",
                  },
                },
              ],
            },
          },
          {
            type: "Section",
            props: {
              id: "memory-content",
              width: "container",
              background: "transparent",
              paddingSides: { top: 32, bottom: 32, left: 16, right: 16 },
              content: [
                {
                  type: "Text",
                  props: {
                    id: "memory-heading",
                    text: "",
                    style: "h1",
                    align: "center",
                  },
                },
                {
                  type:
                    input.targetBlockId === "@new-swiper"
                      ? "PhotoSwiper"
                      : "PhotoGrid",
                  props: { id: input.targetBlockId },
                },
              ],
            },
          },
        ],
      };
  function copy(block: PageBlock): PageBlock {
    const id = crypto.randomUUID();
    if (block.props.id === input.targetBlockId) targetId = id;
    const props: PageBlock["props"] = { ...block.props, id };
    for (const slot of slotNames(block.type, props.count))
      props[slot] = slotContent(block, slot).map(copy);
    return { type: block.type, props };
  }
  const data: PageData = {
    root: { props: { ...source.root.props, showTitle: false } },
    content: templatePlaceholders(layout).content.map(copy),
  };
  let banner: PageBlock | undefined,
    heading: PageBlock | undefined,
    hasDate = false;
  walk(data.content, (block) => {
    if (
      !heading &&
      (block.type === "Banner" ||
        (block.type === "Text" &&
          (block.props.style === "h1" ||
            /<h1[\s>]/i.test(String(block.props.textRich ?? "")))))
    )
      heading = block;
    if (
      block.type === "Text" &&
      String(block.props.textRich ?? "").includes("data-garden-page-date=")
    )
      hasDate = true;
  });
  function findBanner(blocks: PageBlock[]): PageBlock | undefined {
    for (const block of blocks) {
      if (block.type === "Image" && block.props.width === "full") return block;
      if (block.type === "Section" && block.props.width === "full") {
        const nested = findBanner(slotContent(block, "content"));
        if (nested) return nested;
      }
    }
  }
  banner = findBanner(data.content);
  if (!banner) {
    banner = {
      type: "Image",
      props: {
        id: crypto.randomUUID(),
        alt: "",
        width: "full",
        fit: "cover",
        imageMaxHeight: 640,
      },
    };
    data.content.unshift({
      type: "Section",
      props: {
        id: crypto.randomUUID(),
        width: "full",
        background: "transparent",
        padding: 0,
        content: [banner],
      },
    });
  }
  banner.props.photoId = input.coverPhotoId;
  banner.props.alt = input.title;
  if (heading) {
    const field = heading.type === "Banner" ? "heading" : "text";
    heading.props[field] = input.title;
    const rich = heading.props[field + "Rich"];
    if (typeof rich === "string")
      heading.props[field + "Rich"] = headingText(rich, input.title);
  } else {
    heading = {
      type: "Text",
      props: {
        id: crypto.randomUUID(),
        text: input.title,
        style: "h1",
        align: "center",
        paddingSides: { top: 32, bottom: 12, left: 16, right: 16 },
      },
    };
    insertAfter(data.content, banner, heading);
  }
  if (input.hasDate && !hasDate) {
    const date: PageBlock = {
      type: "Text",
      props: {
        id: crypto.randomUUID(),
        text: "",
        textRich: '<p><span data-garden-page-date="long"></span></p>',
        style: "small",
        align: "center",
        paddingSides: { bottom: 24, left: 16, right: 16 },
      },
    };
    insertAfter(data.content, heading, date);
  }
  if (
    !targetId &&
    (input.targetBlockId === "@new-grid" ||
      input.targetBlockId === "@new-swiper")
  ) {
    targetId = crypto.randomUUID();
    const collection: PageBlock = {
      type: input.targetBlockId === "@new-grid" ? "PhotoGrid" : "PhotoSwiper",
      props: { id: targetId },
    };
    data.content.push({
      type: "Section",
      props: {
        id: crypto.randomUUID(),
        width: "container",
        background: "transparent",
        paddingSides: { top: 24, bottom: 32, left: 16, right: 16 },
        content: [collection],
      },
    });
  }
  return { content: data, targetId };
}
