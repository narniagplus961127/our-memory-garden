export type ImageFocalPoint = {
  x: number;
  y: number;
  mobile?: { x: number; y: number };
};

export function validImageFocalPoint(
  value: unknown,
): value is ImageFocalPoint | undefined {
  if (value === undefined) return true;
  const point = (
    item: unknown,
    keys: string[],
  ): item is { x: number; y: number } =>
    typeof item === "object" &&
    item !== null &&
    !Array.isArray(item) &&
    Object.keys(item).every((key) => keys.includes(key)) &&
    ["x", "y"].every((key) => {
      const number = (item as Record<string, unknown>)[key];
      return (
        typeof number === "number" &&
        Number.isFinite(number) &&
        number >= 0 &&
        number <= 100
      );
    });
  return (
    point(value, ["x", "y", "mobile"]) &&
    (!("mobile" in value) ||
      value.mobile === undefined ||
      point(value.mobile, ["x", "y"]))
  );
}

export function validImageMaxHeight(
  value: unknown,
): value is number | undefined {
  return (
    value === undefined ||
    (typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 120 &&
      value <= 2000)
  );
}

export function imageFramingStyle(point?: ImageFocalPoint, maxHeight?: number) {
  return {
    ...(point
      ? {
          "--image-position": `${point.x}% ${point.y}%`,
          "--image-mobile-position": `${point.mobile?.x ?? point.x}% ${point.mobile?.y ?? point.y}%`,
        }
      : {}),
    ...(maxHeight === undefined
      ? {}
      : { "--image-max-height": `${maxHeight}px` }),
  };
}
