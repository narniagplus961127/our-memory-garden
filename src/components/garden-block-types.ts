import type { Slot, RichText } from "@puckeditor/core";
import type { GridPhotoBatch } from "@/lib/photo-grid";
import type { PhotoSwiperOptions } from "@/lib/photo-swiper";
import type { GridSelection, PageCard } from "@/lib/organization";
import type { Destination } from "@/lib/destinations";
import type { ImageFocalPoint } from "@/lib/image-framing";
import type { TextStyle } from "@/lib/pages";
import type { BlockSpacing } from "./block-spacing";
import type { GalleryPhoto } from "./photo-gallery";
import type { DividerIcon } from "@/lib/divider";
import type { LiveCountUpProps } from "./live-count-up";
import type { CustomEmbedProps } from "./custom-embed";
import type { ContentBackground } from "./section-settings";
export type Appearance = {
  animation?: "none" | "fade-in";
  backgroundColor?: string;
  padding?: number;
  paddingSides?: BlockSpacing;
  marginSides?: BlockSpacing;
  radius?: number;
};
type PhotoCollectionProps = {
  gridId?: string;
  gridRevision?: number;
  photoGap?: number;
  photoRadius?: number;
  photoAnimation?: Appearance["animation"];
  initialPhotos?: GridPhotoBatch;
  photosUrl?: string;
};

type GardenBlockProps = {
  Divider: { dividerIcon?: DividerIcon; dividerEmoji?: string };
  LiveCountUp: LiveCountUpProps;
  CustomEmbed: CustomEmbedProps;
  PageGrid: {
    selection: GridSelection;
    showDate?: boolean;
    cards?: PageCard[];
  };
  Text: {
    text: string;
    textRich?: RichText;
    style: TextStyle;
    align?: "left" | "center" | "right";
    mobileAlign?: "inherit" | "center";
    linkText?: string;
    destination?: Destination | null;
  };
  Banner: {
    heading: string;
    headingRich?: RichText;
    descriptionRich?: RichText;
    description: string;
    background?: "transparent" | "paper" | "sage" | "clay";
    align?: "left" | "center" | "right";
  };
  Image: {
    destination?: Destination | null;
    photoId?: string;
    alt: string;
    caption?: string;
    captionRich?: RichText;
    fit?: "cover" | "contain";
    width?: "inset" | "full";
    focalPoint?: ImageFocalPoint;
    imageMaxHeight?: number;
  };
  Gallery: {
    photos: GalleryPhoto[];
  };
  PhotoSwiper: PhotoSwiperOptions & PhotoCollectionProps;
  PhotoGrid: PhotoCollectionProps & { maxColumns?: number };
  Button: {
    label: string;
    labelRich?: RichText;
    href?: string;
    destination?: Destination | null;
    variant?: "primary" | "secondary";
    align?: "left" | "center" | "right";
    width?: "fit" | "full";
    buttonColor?: string;
    textColor?: string;
    buttonPadding?: BlockSpacing;
    buttonRadius?: number;
  };
  Section: {
    width?: "container" | "full";
    background?: "transparent" | "paper" | "sage" | "clay" | "dark-green";
    spacing?: "compact" | "comfortable" | "spacious";
    content: Slot;
    backgroundImage?: {
      photoId: string;
    };
    contentBackground?: ContentBackground;
    borderWidth?: number;
    borderColor?: string;
    columnAlignment?: "top" | "center" | "bottom";
  };
  Swiper: {
    content: Slot;
    slidesPerView?: number;
    mobileSlidesPerView?: number;
    gap?: "compact" | "comfortable" | "spacious";
  };
  Columns: {
    count?: number;
    ratio?:
      "equal" | "wide-left" | "wide-right" | "quarter-left" | "quarter-right";
    gap?: "compact" | "comfortable" | "spacious";
    left: Slot;
    right: Slot;
    third?: Slot;
    fourth?: Slot;
  };
};
export type GardenBlocks = {
  [K in keyof GardenBlockProps]: GardenBlockProps[K] & Appearance;
};
