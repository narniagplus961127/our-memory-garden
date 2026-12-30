"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type RefObject,
} from "react";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";
import { displayPhotoUrl, responsivePhotoSources } from "@/lib/media";
import { photoDescription } from "@/lib/photo-description";
import { maxPhotoZoom, zoomPhotoAt } from "@/lib/photo-viewer-zoom";
import { Modal } from "./modal";
import { PhotoViewerImage } from "./photo-viewer-image";
import { Button } from "./ui/button";

export type ViewerPhoto = {
  photoId: string;
  alt?: string;
  caption?: string;
  width?: number;
  height?: number;
};
type Point = { x: number; y: number };
type Frame = Point & { zoom: number };
const fitted: Frame = { x: 0, y: 0, zoom: 1 };
const maxZoom = maxPhotoZoom;

function ZoomablePhoto({
  photo,
  alt,
  move,
  loadingNext,
}: {
  photo: ViewerPhoto;
  alt: string;
  move: (direction: -1 | 1) => void;
  loadingNext?: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const swipeStart = useRef<Point | null>(null);
  const imageSize = useRef<{ width: number; height: number }>(null);
  const [frame, setFrame] = useState(fitted);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [dimensions, setDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [zoomRequested, setZoomRequested] = useState(false);
  const [interacting, setInteracting] = useState(false);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const measure = () =>
      setViewport({
        width: element.clientWidth,
        height: element.clientHeight,
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (frame.zoom > 1) setZoomRequested(true);
  }, [frame.zoom]);

  const width = photo.width ?? dimensions?.width;
  const height = photo.height ?? dimensions?.height;
  const fittedWidth =
    width && height
      ? Math.min(viewport.width, (viewport.height * width) / height)
      : viewport.width;
  const toolbarLift =
    frame.zoom === 1 && width && height && dimensions
      ? Math.max(0, (viewport.height - (fittedWidth * height) / width) / 2)
      : 0;
  const imageSource = responsivePhotoSources(
    photo.photoId,
    Math.ceil(fittedWidth) + "px",
    photo.width,
  );

  function constrain(zoom: number, x: number, y: number) {
    zoom = Math.max(1, Math.min(maxZoom, zoom));
    const width = stage.current?.clientWidth ?? 0;
    const height = stage.current?.clientHeight ?? 0;
    const imageWidth = photo.width ?? imageSize.current?.width ?? (width || 1);
    const imageHeight =
      photo.height ?? imageSize.current?.height ?? (height || 1);
    const fit = Math.min(width / imageWidth, height / imageHeight);
    const maxX = Math.max(0, (fit * imageWidth * zoom - width) / 2);
    const maxY = Math.max(0, (fit * imageHeight * zoom - height) / 2);
    return {
      zoom,
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  }
  function changeZoom(delta: number) {
    setFrame((current) => fitFrame(zoomPhotoAt(current, current.zoom + delta)));
  }
  function fitFrame(next: Frame) {
    return constrain(next.zoom, next.x, next.y);
  }
  function relativePoint(point: Point) {
    const box = stage.current!.getBoundingClientRect();
    return {
      x: point.x - box.left - box.width / 2,
      y: point.y - box.top - box.height / 2,
    };
  }
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const dialog = element.closest('[role="dialog"]');
    function wheel(event: WheelEvent) {
      if (!event.deltaY || pointers.current.size) return;
      event.preventDefault();
      const unit =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? element!.clientHeight
            : 1;
      const delta = Math.max(-100, Math.min(100, event.deltaY * unit));
      const point = relativePoint({ x: event.clientX, y: event.clientY });
      setFrame((current) =>
        fitFrame(
          zoomPhotoAt(current, current.zoom * Math.exp(-delta * 0.002), point),
        ),
      );
    }
    function key(event: Event) {
      const keyboard = event as KeyboardEvent;
      const target = keyboard.target as Element | null;
      if (
        keyboard.defaultPrevented ||
        keyboard.ctrlKey ||
        keyboard.metaKey ||
        keyboard.altKey ||
        target?.closest('input, textarea, select, [contenteditable="true"]')
      )
        return;
      if (!["+", "=", "-", "0"].includes(keyboard.key)) return;
      keyboard.preventDefault();
      if (keyboard.key === "0") setFrame(fitted);
      else changeZoom(keyboard.key === "-" ? -0.5 : 0.5);
    }
    element.addEventListener("wheel", wheel, { passive: false });
    dialog?.addEventListener("keydown", key);
    return () => {
      element.removeEventListener("wheel", wheel);
      dialog?.removeEventListener("keydown", key);
    };
  }, [photo.width, photo.height]);
  function hold(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const point = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, point);
    setInteracting(true);
    swipeStart.current =
      event.pointerType !== "mouse" &&
      pointers.current.size === 1 &&
      frame.zoom === 1
        ? point
        : null;
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function track(event: PointerEvent<HTMLDivElement>) {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const next = { x: event.clientX, y: event.clientY };
    const dx = next.x - previous.x;
    const dy = next.y - previous.y;
    pointers.current.set(event.pointerId, next);
    const other = [...pointers.current].find(
      ([id]) => id !== event.pointerId,
    )?.[1];
    if (other) {
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      const after = Math.hypot(next.x - other.x, next.y - other.y);
      if (before > 0)
        setFrame((current) =>
          fitFrame(
            zoomPhotoAt(
              current,
              (current.zoom * after) / before,
              relativePoint({
                x: (previous.x + other.x) / 2,
                y: (previous.y + other.y) / 2,
              }),
              relativePoint({
                x: (next.x + other.x) / 2,
                y: (next.y + other.y) / 2,
              }),
            ),
          ),
        );
    } else {
      setFrame((current) =>
        current.zoom === 1
          ? current
          : constrain(current.zoom, current.x + dx, current.y + dy),
      );
    }
  }
  function release(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const start = swipeStart.current;
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 0) setInteracting(false);
    swipeStart.current = null;
    if (cancelled || !start || frame.zoom !== 1) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.2)
      move(dx < 0 ? 1 : -1);
  }

  return (
    <>
      <div
        ref={stage}
        className="photo-lightbox-pan"
        data-zoom={frame.zoom > 1}
        data-loaded={dimensions !== null}
        data-interacting={interacting}
        onPointerDown={hold}
        onPointerMove={track}
        onPointerUp={release}
        onPointerCancel={(event) => release(event, true)}
        onLostPointerCapture={(event) => release(event, true)}
        onDoubleClick={(event) => {
          const point = relativePoint({ x: event.clientX, y: event.clientY });
          setFrame((current) =>
            current.zoom > 1
              ? fitted
              : fitFrame(zoomPhotoAt(current, 2, point)),
          );
        }}
      >
        {viewport.width > 0 && (
          <PhotoViewerImage
            source={imageSource}
            detailSrc={displayPhotoUrl(photo.photoId)}
            detailRequested={zoomRequested || frame.zoom > 1}
            loadingNext={loadingNext}
            alt={alt}
            onDimensions={(size) => {
              imageSize.current = size;
              setDimensions((current) =>
                current?.width === size.width && current?.height === size.height
                  ? current
                  : size,
              );
            }}
            style={{
              transform: `translate(${frame.x}px, ${frame.y}px) scale(${frame.zoom})`,
            }}
          />
        )}
      </div>
      <div
        className="photo-lightbox-zoom"
        role="group"
        aria-label="Photo zoom"
        style={{ "--photo-toolbar-lift": toolbarLift + "px" } as CSSProperties}
      >
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Zoom out"
          aria-keyshortcuts="-"
          title="Zoom out (−)"
          disabled={frame.zoom <= 1}
          onClick={() => changeZoom(-0.5)}
        >
          <ZoomOut aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Reset zoom"
          aria-keyshortcuts="0"
          title="Reset zoom (0)"
          className="photo-lightbox-zoom-value"
          disabled={frame.zoom <= 1}
          onClick={() => setFrame(fitted)}
        >
          {Math.round(frame.zoom * 100)}%
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Zoom in"
          aria-keyshortcuts="= Shift+="
          title="Zoom in (+) · Scroll or pinch over the photo"
          disabled={frame.zoom >= maxZoom}
          onClick={() => changeZoom(0.5)}
        >
          <ZoomIn aria-hidden="true" />
        </Button>
      </div>
    </>
  );
}

export function PhotoViewer({
  photo,
  navigation,
  label,
  trigger,
  onClose,
}: {
  photo: ViewerPhoto;
  label?: string;
  navigation?: {
    index: number;
    total: number;
    canNext: boolean;
    loading?: boolean;
    error?: string;
    onMove: (direction: -1 | 1) => void;
  };
  trigger: RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const alt =
    photoDescription(photo.alt, photo.caption) ||
    (navigation ? "Photo " + (navigation.index + 1) : "Photo");
  function move(direction: -1 | 1) {
    if (
      navigation &&
      ((direction === -1 && navigation.index > 0) ||
        (direction === 1 && navigation.canNext && !navigation.loading))
    )
      navigation.onMove(direction);
  }

  return (
    <Modal
      title={navigation ? "Photos" : "Photo"}
      label={label ?? (navigation ? "Photo grid viewer" : "Photo viewer")}
      closeLabel="Close photo viewer"
      onClose={onClose}
      returnFocus={trigger}
      className="photo-lightbox"
      onKeyDown={(event) => {
        if (
          navigation &&
          (event.key === "ArrowLeft" || event.key === "ArrowRight")
        ) {
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div className="photo-lightbox-stage">
        <ZoomablePhoto
          key={`${navigation?.index ?? ""}:${photo.photoId}`}
          photo={photo}
          alt={alt}
          move={move}
          loadingNext={navigation?.loading}
        />
        {navigation && (
          <>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="photo-lightbox-previous"
              aria-label="Previous photo"
              disabled={navigation.index === 0}
              onClick={() => move(-1)}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="photo-lightbox-next"
              aria-label="Next photo"
              disabled={!navigation.canNext || navigation.loading}
              onClick={() => move(1)}
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </>
        )}
      </div>
      {(navigation || photo.caption) && (
        <div className="photo-lightbox-caption">
          {photo.caption && <p>{photo.caption}</p>}
          {navigation && (
            <span aria-live="polite">
              {navigation.index + 1} of {navigation.total}
            </span>
          )}
          {navigation?.error && <p role="alert">{navigation.error}</p>}
        </div>
      )}
    </Modal>
  );
}
