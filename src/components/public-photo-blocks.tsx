import { PhotoGridBlock, PhotoSwiperBlock } from "./lazy-photo-blocks";
import type { GardenBlocks } from "./garden-block-types";

export function PublicGrid({
  id,
  initialPhotos,
  photosUrl,
  maxColumns,
  photoGap,
  photoRadius,
  photoAnimation,
}: GardenBlocks["PhotoGrid"] & { id: string; editing: boolean }) {
  return (
    <PhotoGridBlock
      key={photosUrl ?? id}
      initial={initialPhotos}
      url={photosUrl}
      maxColumns={maxColumns}
      gap={photoGap}
      radius={photoRadius}
      photoAnimation={photoAnimation}
    />
  );
}

export function PublicPhotoSwiper({
  id,
  initialPhotos,
  photosUrl,
  photoGap,
  photoRadius,
  photoAnimation,
  ...options
}: GardenBlocks["PhotoSwiper"] & { id: string; editing: boolean }) {
  return (
    <PhotoSwiperBlock
      key={photosUrl ?? id}
      initial={initialPhotos}
      url={photosUrl}
      gap={photoGap}
      radius={photoRadius}
      photoAnimation={photoAnimation}
      {...options}
    />
  );
}
