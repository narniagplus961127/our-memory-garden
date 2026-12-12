export type PhotoPoint = { x: number; y: number };
export type PhotoFrame = PhotoPoint & { zoom: number };
export const maxPhotoZoom = 4;

// Keep the same image point under the pointer (or moving pinch midpoint).
export function zoomPhotoAt(
  current: PhotoFrame,
  zoom: number,
  from: PhotoPoint = { x: 0, y: 0 },
  to: PhotoPoint = from,
): PhotoFrame {
  zoom = Math.max(1, Math.min(maxPhotoZoom, zoom));
  const ratio = zoom / current.zoom;
  return {
    zoom,
    x: to.x + (current.x - from.x) * ratio,
    y: to.y + (current.y - from.y) * ratio,
  };
}
