import type { Data } from "@puckeditor/core";
import type { GardenBlocks } from "./garden-block-types";
import { Render } from "@puckeditor/core/rsc";
import { gardenPublicConfig } from "./garden-public-config";
import type { PageData } from "@/lib/pages";
import { gridPages } from "@/lib/server/organization";
import { currentAdministrator } from "@/lib/server/auth";
import { slotNames, slotContent, type PageBlock } from "@/lib/blocks";
import { inlinePageData, renderPageDates } from "@/lib/rich-text";
import { gridPhotosUrl, type PhotoGridRef } from "@/lib/photo-grid";
import { readGridBatch } from "@/lib/server/photo-grids";
import { preload } from "react-dom";
import { Suspense, type ComponentProps, type ReactNode } from "react";
import {
  CardGridSkeleton,
  MediaGridSkeleton,
  PhotoSkeleton,
} from "./loading-skeletons";
import { PublicGrid, PublicPhotoSwiper } from "./public-photo-blocks";
import { PageCards } from "./page-cards";
import type { GardenRenderAdapters } from "./garden-renderers";
import {
  leadingPagePhoto,
  leadingPhotoSources,
} from "@/lib/page-image-priority";

export async function GardenContent({
  data,
  pageId,
  history,
  pageDate,
  anonymous = false,
  introAction,
}: {
  data: PageData;
  pageId: string;
  history?: number;
  pageDate?: string | null;
  anonymous?: boolean;
  introAction?: { blockId: string; content: ReactNode };
}) {
  const leading = leadingPagePhoto(data);
  if (leading) {
    const sources = leadingPhotoSources(leading.photoId);
    preload(sources.src, {
      as: "image",
      imageSrcSet: sources.srcSet,
      imageSizes: sources.sizes,
      fetchPriority: "high",
    });
  }
  function resolveDates(blocks: PageBlock[]): PageBlock[] {
    return blocks.map((block) => {
      const props = { ...block.props };
      if (block.type === "Text" && typeof props.textRich === "string")
        props.textRich = renderPageDates(props.textRich, pageDate);
      for (const slot of slotNames(block.type, block.props.count))
        props[slot] = resolveDates(slotContent(block, slot));
      return { ...block, props };
    });
  }

  async function readPhotos(id: string, ref: PhotoGridRef) {
    return {
      initialPhotos: await readGridBatch(ref, 0),
      photosUrl: gridPhotosUrl(pageId, id, ref, history),
    };
  }

  async function ResolvedGrid(props: ComponentProps<typeof PublicGrid>) {
    const { gridId, gridRevision } = props;
    const result =
      gridId && gridRevision
        ? await readPhotos(props.id, { gridId, gridRevision })
        : {};
    return <PublicGrid {...props} {...result} />;
  }

  async function ResolvedSwiper(
    props: ComponentProps<typeof PublicPhotoSwiper>,
  ) {
    const { gridId, gridRevision } = props;
    const result =
      gridId && gridRevision
        ? await readPhotos(props.id, { gridId, gridRevision })
        : {};
    return <PublicPhotoSwiper {...props} {...result} />;
  }

  async function ResolvedPageGrid({
    selection,
    showDate,
  }: ComponentProps<GardenRenderAdapters["PageGridCanvas"]>) {
    const administrator = anonymous ? null : await currentAdministrator();
    const cards = await gridPages(selection, administrator);
    return <PageCards cards={cards} showDate={showDate} deferCovers />;
  }

  return (
    <Render
      config={gardenPublicConfig(leading?.blockId, leading?.sectionIds, {
        introAction,
        GridCanvas: (props) => (
          <Suspense fallback={<MediaGridSkeleton compact />}>
            <ResolvedGrid {...props} />
          </Suspense>
        ),
        PhotoSwiperCanvas: (props) => (
          <Suspense fallback={<PhotoSkeleton />}>
            <ResolvedSwiper {...props} />
          </Suspense>
        ),
        PageGridCanvas: (props) => (
          <Suspense
            fallback={
              <CardGridSkeleton
                count={Math.min(
                  6,
                  props.selection.limit ?? 6,
                  props.selection.mode === "manual"
                    ? props.selection.pageIds.length
                    : 6,
                )}
              />
            }
          >
            <ResolvedPageGrid {...props} />
          </Suspense>
        ),
      })}
      data={
        {
          ...data,
          content: resolveDates(inlinePageData(data).content),
        } as Data<GardenBlocks, { showTitle?: boolean }>
      }
    />
  );
}
