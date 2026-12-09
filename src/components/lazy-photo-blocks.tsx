"use client";

import { lazy, Suspense, type ComponentProps } from "react";
import { MediaGridSkeleton, PhotoSkeleton } from "./loading-skeletons";

const Grid = lazy(() =>
  import("./photo-grid-block").then((module) => ({
    default: module.PhotoGridBlock,
  })),
);
const Swiper = lazy(() =>
  import("./photo-swiper-block").then((module) => ({
    default: module.PhotoSwiperBlock,
  })),
);

// Keep SSR photo markup. Pages without a block never request its interaction
// chunk; the editor continues to import its interactive canvas directly.
export function PhotoGridBlock(props: ComponentProps<typeof Grid>) {
  return (
    <Suspense fallback={<MediaGridSkeleton compact />}>
      <Grid {...props} />
    </Suspense>
  );
}
export function PhotoSwiperBlock(props: ComponentProps<typeof Swiper>) {
  return (
    <Suspense fallback={<PhotoSkeleton />}>
      <Swiper {...props} />
    </Suspense>
  );
}
