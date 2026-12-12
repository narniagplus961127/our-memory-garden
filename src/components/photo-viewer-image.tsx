"use client";

import { useState, type CSSProperties } from "react";
import { PhotoImage } from "./photo-image";
import { Button } from "./ui/button";

export function PhotoViewerImage({
  source,
  detailSrc,
  detailRequested,
  loadingNext,
  alt,
  style,
  onDimensions,
}: {
  source: { src: string; srcSet?: string; sizes?: string };
  detailSrc: string;
  detailRequested: boolean;
  loadingNext?: boolean;
  alt: string;
  style: CSSProperties;
  onDimensions: (size: { width: number; height: number }) => void;
}) {
  const [previewReady, setPreviewReady] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [detailReady, setDetailReady] = useState(false);
  const [detailFailed, setDetailFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const loading = loadingNext
    ? "Loading next photo…"
    : !previewReady && !previewFailed
      ? "Loading photo…"
      : detailRequested && previewReady && !detailReady && !detailFailed
        ? "Loading sharper photo…"
        : "";

  return (
    <>
      <PhotoImage
        {...source}
        className="photo-lightbox-preview"
        alt={alt}
        draggable={false}
        onLoad={(event) => {
          setPreviewReady(true);
          setPreviewFailed(false);
          onDimensions({
            width: event.currentTarget.naturalWidth,
            height: event.currentTarget.naturalHeight,
          });
        }}
        onError={() => setPreviewFailed(true)}
        style={style}
      />
      {detailRequested && previewReady && (
        <img
          key={attempt}
          className="photo-lightbox-detail"
          src={
            attempt
              ? detailSrc +
                (detailSrc.includes("?") ? "&" : "?") +
                "retry=" +
                attempt
              : detailSrc
          }
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          onLoad={() => setDetailReady(true)}
          onError={() => setDetailFailed(true)}
          style={{ ...style, opacity: detailReady ? 1 : 0 }}
        />
      )}
      {loading && (
        <div className="photo-lightbox-loading" role="status">
          {loading}
        </div>
      )}
      {detailFailed && !loadingNext && (
        <div className="photo-lightbox-detail-error" role="status">
          <span>Showing preview. Sharper photo couldn’t load.</span>
          <Button
            variant="outline"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => {
              setDetailFailed(false);
              setAttempt((current) => current + 1);
            }}
          >
            Retry sharper photo
          </Button>
        </div>
      )}
    </>
  );
}
