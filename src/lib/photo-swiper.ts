export type PhotoSwiperOptions = {
  photoLayout?: "grid" | "swiper";
  swiperDesktop?: number;
  swiperMobile?: number;
  swiperShape?: "original" | "square" | "landscape" | "portrait";
  swiperArrows?: boolean;
  swiperDots?: boolean;
  swiperAutoplay?: boolean;
  swiperInterval?: number;
  swiperLoop?: boolean;
  swiperZoom?: boolean;
};

export const photoSwiperDefaults = {
  swiperDesktop: 1,
  swiperMobile: 1,
  swiperShape: "original",
  swiperArrows: true,
  swiperDots: true,
  swiperAutoplay: false,
  swiperInterval: 5,
  swiperLoop: false,
  swiperZoom: true,
} as const;

export function validPhotoSwiperOptions(value: Record<string, unknown>) {
  return (
    (value.photoLayout === undefined ||
      value.photoLayout === "grid" ||
      value.photoLayout === "swiper") &&
    (value.swiperShape === undefined ||
      (typeof value.swiperShape === "string" &&
        ["original", "square", "landscape", "portrait"].includes(
          value.swiperShape,
        ))) &&
    [
      ["swiperDesktop", 1, 4],
      ["swiperMobile", 1, 2],
      ["swiperInterval", 2, 60],
    ].every(([key, min, max]) => {
      const n = value[key as string];
      return (
        n === undefined ||
        (typeof n === "number" &&
          Number.isInteger(n) &&
          n >= Number(min) &&
          n <= Number(max))
      );
    }) &&
    [
      "swiperArrows",
      "swiperDots",
      "swiperAutoplay",
      "swiperLoop",
      "swiperZoom",
    ].every(
      (key) => value[key] === undefined || typeof value[key] === "boolean",
    )
  );
}

export function photoSwiperStart(
  index: number,
  total: number,
  visible: number,
) {
  return Math.max(0, Math.min(index, Math.max(0, total - visible)));
}

// Keep navigation bounded even for collections containing thousands of photos.
export function photoSwiperDots(index: number, last: number) {
  const count = Math.min(7, last + 1);
  const first = Math.max(0, Math.min(index - 3, last - count + 1));
  return Array.from({ length: count }, (_, offset) => first + offset);
}
