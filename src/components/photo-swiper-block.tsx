"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
} from "react";
import { flushSync } from "react-dom";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { photoGridBatchSize, type GridPhotoBatch } from "@/lib/photo-grid";
import {
  photoSwiperDots,
  photoSwiperStart,
  type PhotoSwiperOptions,
} from "@/lib/photo-swiper";
import { responsivePhotoSources } from "@/lib/media";
import { photoDescription } from "@/lib/photo-description";
import { AnimatedBlock } from "./animated-block";
import { PhotoImage } from "./photo-image";
import { PhotoViewer } from "./lazy-photo-viewer";
import { Button } from "./ui/button";
import { usePhotoCollection } from "./use-photo-collection";
import { PhotoSkeleton } from "./loading-skeletons";

export function PhotoSwiperBlock({
  initial,
  url,
  editing = false,
  gap = 16,
  radius = 2,
  photoAnimation = "fade-in",
  swiperDesktop = 1,
  swiperMobile = 1,
  swiperShape = "original",
  swiperArrows = true,
  swiperDots = true,
  swiperAutoplay = false,
  swiperInterval = 5,
  swiperLoop = false,
  swiperZoom = true,
}: PhotoSwiperOptions & {
  initial?: GridPhotoBatch;
  url?: string;
  editing?: boolean;
  gap?: number;
  radius?: number;
  photoAnimation?: ComponentProps<typeof AnimatedBlock>["animation"];
}) {
  const collection = usePhotoCollection(initial, url);
  const { total, loading, error, ensureRange } = collection;
  const viewport = useRef<HTMLDivElement>(null);
  const region = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const viewerMove = useRef(0);
  const first = useRef(0);
  const id = useId();
  const [width, setWidth] = useState(0);
  const [start, setStart] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [hidden, setHidden] = useState(false);
  const visible = width > 560 ? swiperDesktop : swiperMobile;
  const last = Math.max(0, total - visible);
  const current = Math.min(start, last);
  const slideWidth = width
    ? Math.max(1, (width - gap * (visible - 1)) / visible)
    : 0;
  const step = slideWidth + gap;

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const measure = () =>
      setWidth((previous) =>
        previous === element.clientWidth ? previous : element.clientWidth,
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = region.current;
    if (editing || !element) return;
    if (typeof IntersectionObserver === "undefined") {
      setNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "180px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [editing]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    const visibility = () => setHidden(document.hidden);
    update();
    visibility();
    media.addEventListener("change", update);
    document.addEventListener("visibilitychange", visibility);
    const observer = new IntersectionObserver((entries) =>
      setInView(Boolean(entries[0]?.isIntersecting)),
    );
    if (region.current) observer.observe(region.current);
    return () => {
      media.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", visibility);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const next = photoSwiperStart(first.current, total, visible);
    first.current = next;
    setStart((previous) => (previous === next ? previous : next));
    if (width)
      viewport.current?.scrollTo({ left: next * step, behavior: "instant" });
  }, [width, gap, visible, total, step]);

  useEffect(() => {
    if (active === null)
      void ensureRange(
        Math.max(0, current - 1),
        total ? Math.min(total - 1, current + visible) : 0,
      );
  }, [current, visible, total, ensureRange, active]);

  const go = useCallback(
    (requested: number) => {
      const target =
        swiperLoop && requested < 0
          ? last
          : swiperLoop && requested > last
            ? 0
            : photoSwiperStart(requested, total, visible);
      void ensureRange(
        Math.max(0, target - 1),
        Math.min(total - 1, target + visible),
      );
      const smooth =
        !reduced && Math.abs(target - first.current) <= visible + 1;
      // Native snap points must exist before a distant jump or loop. Otherwise
      // the browser snaps to the nearest slide in the old virtual window.
      flushSync(() => {
        first.current = target;
        setStart(target);
      });
      viewport.current?.scrollTo({
        left: target * step,
        behavior: smooth ? "smooth" : "instant",
      });
    },
    [last, swiperLoop, total, visible, step, reduced, ensureRange],
  );

  useEffect(() => {
    if (
      !swiperAutoplay ||
      paused ||
      reduced ||
      editing ||
      hovered ||
      focused ||
      hidden ||
      !inView ||
      loading ||
      error ||
      active !== null ||
      last === 0 ||
      (!swiperLoop && current === last)
    )
      return;
    const timer = setTimeout(() => go(current + 1), swiperInterval * 1000);
    return () => clearTimeout(timer);
  }, [
    swiperAutoplay,
    paused,
    reduced,
    editing,
    hovered,
    focused,
    hidden,
    inView,
    loading,
    error,
    active,
    last,
    swiperLoop,
    current,
    swiperInterval,
    go,
  ]);

  const rangeStart = Math.max(0, current - 2);
  const rangeEnd = Math.min(total - 1, current + visible + 1);
  const indices = Array.from(
    { length: Math.max(0, rangeEnd - rangeStart + 1) },
    (_, index) => rangeStart + index,
  );
  const selected = active === null ? undefined : collection.photo(active);
  async function moveViewer(direction: number) {
    if (active === null) return;
    const target = Math.max(0, Math.min(total - 1, active + direction));
    const request = ++viewerMove.current;
    const batch = await ensureRange(target, target);
    if (
      request === viewerMove.current &&
      batch?.photos[target % photoGridBatchSize]
    )
      setActive(target);
  }
  const aspect =
    swiperShape === "square"
      ? "1"
      : swiperShape === "portrait"
        ? "3 / 4"
        : swiperShape === "landscape"
          ? "16 / 9"
          : swiperShape === "photo"
            ? "3 / 2"
            : "4 / 3";
  return (
    <div
      ref={region}
      className="garden-photo-swiper"
      role="region"
      aria-roledescription="carousel"
      aria-label="Photo swiper"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => {
        setFocused(true);
        setNearViewport(true);
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
    >
      <div
        className="photo-swiper-rail"
        data-controls={swiperArrows && last > 0}
      >
        {swiperArrows && last > 0 && (
          <Button
            size="icon"
            variant="outline"
            className="photo-swiper-previous"
            aria-label="Previous photos"
            aria-controls={id}
            disabled={!swiperLoop && current === 0}
            onClick={() => go(current - 1)}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
        )}
        <div
          id={id}
          ref={viewport}
          className="photo-swiper-viewport"
          tabIndex={last > 0 ? 0 : undefined}
          onScroll={(event) => {
            if (!width) return;
            const next = photoSwiperStart(
              Math.round(event.currentTarget.scrollLeft / step),
              total,
              visible,
            );
            first.current = next;
            setStart((previous) => (previous === next ? previous : next));
          }}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return;
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              go(current + (event.key === "ArrowLeft" ? -1 : 1));
            }
          }}
        >
          <div
            className="photo-swiper-track"
            style={
              {
                gap,
                "--photo-swiper-count": visible,
                "--photo-swiper-gap": gap + "px",
              } as CSSProperties
            }
          >
            {rangeStart > 0 && (
              <div
                aria-hidden="true"
                className="photo-swiper-spacer"
                style={{ flexBasis: Math.max(0, rangeStart * step - gap) }}
              />
            )}
            {indices.map((index) => {
              const photo = collection.photo(index);
              const shown = index >= current && index < current + visible;
              const nearby = index >= current - 1 && index <= current + visible;
              const alt =
                photoDescription(photo?.alt, photo?.caption) ||
                "Photo " + (index + 1);
              const source: ComponentProps<typeof PhotoImage> | null =
                photo && nearby
                  ? {
                      ...responsivePhotoSources(
                        photo.photoId,
                        slideWidth
                          ? Math.ceil(Math.max(1, slideWidth - 26)) + "px"
                          : "100vw",
                        photo.width,
                      ),
                      width: photo.width,
                      height: photo.height,
                      alt,
                      loading: "lazy",
                      style: {
                        objectFit:
                          swiperShape === "original" ? "contain" : "cover",
                      },
                    }
                  : null;
              const image = (
                <div
                  className="photo-swiper-image"
                  data-shape={swiperShape}
                  style={{ aspectRatio: aspect, borderRadius: radius }}
                >
                  {source && (editing || nearViewport) ? (
                    <PhotoImage embedded {...source} />
                  ) : (
                    <>
                      <span
                        className="photo-swiper-loading"
                        role="img"
                        aria-label={alt}
                      >
                        {shown && !error ? "Loading photo…" : ""}
                      </span>
                      {source && (
                        <noscript>
                          <img {...source} />
                        </noscript>
                      )}
                    </>
                  )}
                </div>
              );
              return (
                <AnimatedBlock
                  as="figure"
                  key={index}
                  animation={photoAnimation}
                  editing={editing}
                  className="photo-swiper-slide"
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${index + 1} of ${total}`}
                  aria-hidden={!shown}
                  style={{ flexBasis: slideWidth || undefined }}
                >
                  {swiperZoom && !editing && photo ? (
                    <button
                      type="button"
                      tabIndex={shown ? 0 : -1}
                      aria-label={"Open " + alt}
                      onClick={(event) => {
                        trigger.current = event.currentTarget;
                        setActive(index);
                      }}
                    >
                      {image}
                    </button>
                  ) : (
                    image
                  )}
                  {photo?.caption && <figcaption>{photo.caption}</figcaption>}
                </AnimatedBlock>
              );
            })}
            {rangeEnd < total - 1 && (
              <div
                aria-hidden="true"
                className="photo-swiper-spacer"
                style={{
                  flexBasis: Math.max(0, (total - rangeEnd - 1) * step - gap),
                }}
              />
            )}
          </div>
        </div>
        {swiperArrows && last > 0 && (
          <Button
            size="icon"
            variant="outline"
            className="photo-swiper-next"
            aria-label="Next photos"
            aria-controls={id}
            disabled={!swiperLoop && current === last}
            onClick={() => go(current + 1)}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        )}
      </div>
      {!total && !loading && !error && (
        <p className="photo-grid-placeholder">
          {editing ? "Add photos using the Photos settings." : "No photos yet."}
        </p>
      )}
      {loading && !total && <PhotoSkeleton />}
      {error && (
        <p role="alert" className="photo-grid-feedback">
          {error}{" "}
          <Button variant="outline" onClick={() => void collection.retry()}>
            Retry photos
          </Button>
        </p>
      )}
      {total > 0 && (
        <div className="photo-swiper-footer">
          <span
            className="photo-swiper-counter"
            aria-live={swiperAutoplay ? "off" : "polite"}
          >
            {current + 1}
            {visible > 1
              ? "–" + Math.min(total, current + visible)
              : ""} of {total}
          </span>
          {swiperDots && last > 0 && (
            <nav
              className="garden-swiper-pagination"
              aria-label="Photo swiper pagination"
            >
              {photoSwiperDots(current, last).map((index) => (
                <button
                  type="button"
                  key={index}
                  aria-label={"Go to photo " + (index + 1)}
                  aria-current={index === current ? "page" : undefined}
                  onClick={() => go(index)}
                >
                  <span />
                </button>
              ))}
            </nav>
          )}
          {swiperAutoplay && !editing && !reduced && last > 0 && (
            <Button
              size="icon"
              variant="outline"
              aria-label={paused ? "Play slideshow" : "Pause slideshow"}
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? (
                <Play aria-hidden="true" />
              ) : (
                <Pause aria-hidden="true" />
              )}
            </Button>
          )}
        </div>
      )}
      {selected && active !== null && (
        <PhotoViewer
          photo={selected}
          label="Photo swiper viewer"
          trigger={trigger}
          onClose={() => {
            viewerMove.current++;
            if (!trigger.current?.isConnected)
              trigger.current = viewport.current;
            setActive(null);
          }}
          navigation={{
            index: active,
            total,
            canNext: active < total - 1,
            loading,
            error,
            onMove: (direction) => void moveViewer(direction),
          }}
        />
      )}
    </div>
  );
}
