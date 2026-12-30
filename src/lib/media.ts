export type PhotoUsage = {
  id: string;
  title: string;
  visibility: "public" | "private";
  deleted: boolean;
  history?: boolean;
};
export type Photo = {
  id: string;
  name: string;
  labels?: string[];
  metadataVersion?: number;
  deletionPending?: boolean;
  deletionError?: string;
  width: number;
  height: number;
  original_bytes: number;
  display_bytes: number;
  publiclyAccessible: boolean;
  usages: PhotoUsage[];
};
export type PhotoListItem = Pick<
  Photo,
  "id" | "name" | "width" | "publiclyAccessible" | "labels"
> & {
  deletionPending: boolean;
  usageCount: number;
  uploadedAt: string;
};
export type PhotoLibraryPage = {
  photos: PhotoListItem[];
  nextCursor: string | null;
};
export const photoLibraryPageSize = 24;

export const MAX_PHOTO_BYTES = 25 * 1024 * 1024;
export const displayPhotoUrl = (id: string) =>
  "/api/media/" + encodeURIComponent(id) + "/display";

export const photoVariantWidths = [320, 640, 1280] as const;
export type PhotoVariantWidth = (typeof photoVariantWidths)[number];
export const photoCardWidths = [320, 480, 640] as const;
export type PhotoCardKind = `card-${(typeof photoCardWidths)[number]}`;
const cardDisplaySuffix = "/display-cards-v1.webp";
export const newPhotoDisplayKey = (id: string) => id + cardDisplaySuffix;
export const hasStoredCardPreviews = (key: string) =>
  key.endsWith(cardDisplaySuffix);
export const photoCardKey = (key: string, width: number) =>
  `${key}.card-${width}.v1.webp`;
export const storedPhotoCardKeys = (key: string) =>
  hasStoredCardPreviews(key)
    ? photoCardWidths.map((width) => photoCardKey(key, width))
    : [];
export function legacyCardThumbnailWidth(
  photo: { width: number; thumbnails_ready: boolean },
  cardWidth: (typeof photoCardWidths)[number],
) {
  return photo.thumbnails_ready
    ? photoVariantWidths.find(
        (width) => width >= cardWidth && width < photo.width,
      )
    : undefined;
}
export function cardPhotoSources(
  id: string,
  {
    sizes = "(max-width: 760px) calc(100vw - 64px), (max-width: 1023px) 45vw, 340px",
    eager = false,
  }: { sizes?: string; eager?: boolean } = {},
) {
  const prefix = "/api/media/" + encodeURIComponent(id) + "/card-";
  return {
    src: prefix + "320",
    srcSet: photoCardWidths
      .map((width) => prefix + width + " " + width + "w")
      .join(", "),
    sizes: eager ? sizes : "auto, " + sizes,
  };
}

export const photoThumbnailKind = (width: PhotoVariantWidth) =>
  "thumb-" + width;
type PhotoDelivery = "auto" | "uncached";
export const thumbnailPhotoUrl = (
  id: string,
  width: PhotoVariantWidth = 320,
  delivery: PhotoDelivery = "auto",
) =>
  (delivery === "uncached" ? "/api/media-access/" : "/api/media/") +
  encodeURIComponent(id) +
  "/" +
  photoThumbnailKind(width);

export function responsivePhotoSources(
  id: string,
  sizes: string,
  intrinsicWidth?: number,
  maxWidth: PhotoVariantWidth = 1280,
  delivery: PhotoDelivery = "auto",
) {
  const widths = photoVariantWidths.filter((width) => width <= maxWidth);
  const candidates =
    intrinsicWidth && intrinsicWidth < maxWidth
      ? widths.filter((width) => width < intrinsicWidth)
      : widths;
  const sources = candidates.map(
    (width) => thumbnailPhotoUrl(id, width, delivery) + " " + width + "w",
  );
  if (intrinsicWidth && intrinsicWidth < maxWidth) {
    const largest = widths.find((width) => width >= intrinsicWidth) ?? maxWidth;
    sources.push(
      thumbnailPhotoUrl(id, largest, delivery) + " " + intrinsicWidth + "w",
    );
  }
  return {
    src: thumbnailPhotoUrl(id, maxWidth > 320 ? 640 : 320, delivery),
    srcSet: sources.join(", "),
    sizes: "auto, " + sizes,
  };
}
export const photoPageLimit = 5000;
