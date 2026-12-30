import type { Config } from "@puckeditor/core";
import type { GardenBlocks } from "./garden-block-types";
import {
  createGardenRenderers,
  type GardenRenderAdapters,
} from "./garden-renderers";
import { renderedRichField } from "./garden-rich-options";
import { PublicGrid, PublicPhotoSwiper } from "./public-photo-blocks";
import { PageCards } from "./page-cards";
import type { ReactNode } from "react";

// Public rendering needs slot and rich-text semantics, never editor field controls.
export function gardenPublicConfig(
  leadingImageId?: string,
  leadingSectionIds: readonly string[] = [],
  {
    introAction,
    ...collectionAdapters
  }: Partial<
    Pick<
      GardenRenderAdapters,
      "GridCanvas" | "PhotoSwiperCanvas" | "PageGridCanvas"
    >
  > & { introAction?: { blockId: string; content: ReactNode } } = {},
): Config<GardenBlocks, { showTitle?: boolean }> {
  const renderers = createGardenRenderers(
    {
      GridCanvas: PublicGrid,
      PhotoSwiperCanvas: PublicPhotoSwiper,
      PageGridCanvas: ({ cards = [], showDate }) => (
        <PageCards cards={cards} showDate={showDate} />
      ),
      ...collectionAdapters,
    },
    leadingImageId,
    leadingSectionIds,
  );
  function withIntroAction(id: string, block: ReactNode) {
    return (
      <>
        {block}
        {introAction?.blockId === id && introAction.content}
      </>
    );
  }
  return {
    root: {
      render: ({ children }) => (
        <div className="garden-document">{children}</div>
      ),
    },
    components: {
      Divider: { render: renderers.Divider },
      LiveCountUp: { render: renderers.LiveCountUp },
      CustomEmbed: { render: renderers.CustomEmbed },
      PhotoGrid: { render: renderers.PhotoGrid },
      PhotoSwiper: { render: renderers.PhotoSwiper },
      PageGrid: { render: renderers.PageGrid },
      Text: {
        render: (props) => withIntroAction(props.id, renderers.Text(props)),
        fields: {
          text: { type: "text" },
          style: { type: "text" },
          textRich: renderedRichField("Text content", "rendered"),
        },
      },
      Banner: {
        render: (props) => withIntroAction(props.id, renderers.Banner(props)),
        fields: {
          heading: { type: "text" },
          description: { type: "text" },
          headingRich: renderedRichField("Heading"),
          descriptionRich: renderedRichField("Description"),
        },
      },
      Image: {
        render: renderers.Image,
        fields: {
          alt: { type: "text" },
          captionRich: renderedRichField("Caption"),
        },
      },
      Gallery: { render: renderers.Gallery },
      Button: {
        render: renderers.Button,
        fields: {
          label: { type: "text" },
          labelRich: renderedRichField("Button label"),
        },
      },
      Section: {
        render: renderers.Section,
        fields: { content: { type: "slot" } },
      },
      Swiper: {
        render: renderers.Swiper,
        fields: { content: { type: "slot" } },
      },
      Columns: {
        render: renderers.Columns,
        fields: {
          left: { type: "slot" },
          right: { type: "slot" },
          third: { type: "slot" },
          fourth: { type: "slot" },
        },
      },
    },
  };
}
