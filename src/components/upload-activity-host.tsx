"use client";

import { lazy, Suspense, useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  hasUploadActivity,
  hasUnfinishedUploads,
  noUploadActivity,
  subscribeToUploadActivity,
} from "@/lib/upload-activity";

const PhotoActivity = lazy(() =>
  import("./photo-uploads").then(({ PhotoUploadActivity }) => ({
    default: PhotoUploadActivity,
  })),
);
const MusicActivity = lazy(() =>
  import("./music-uploads").then(({ MusicUploadActivity }) => ({
    default: MusicUploadActivity,
  })),
);

export function UploadActivityHost() {
  const router = useRouter();
  const active = useSyncExternalStore(
    subscribeToUploadActivity,
    hasUploadActivity,
    noUploadActivity,
  );
  useEffect(() => {
    if (!active) return;
    // Plain same-tab links also need client navigation while uploads are active.
    function navigate(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        !hasUnfinishedUploads()
      )
        return;
      const anchor =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.hasAttribute("download") ||
        (anchor.target && anchor.target !== "_self")
      )
        return;
      const url = new URL(anchor.href);
      if (
        url.origin !== location.origin ||
        url.pathname.startsWith("/api/") ||
        (url.pathname === location.pathname &&
          url.search === location.search &&
          url.hash)
      )
        return;
      event.preventDefault();
      router.push(url.pathname + url.search + url.hash);
    }
    document.addEventListener("click", navigate);
    return () => document.removeEventListener("click", navigate);
  }, [active, router]);
  if (!active) return null;
  return (
    <Suspense fallback={null}>
      <PhotoActivity />
      <MusicActivity />
    </Suspense>
  );
}
