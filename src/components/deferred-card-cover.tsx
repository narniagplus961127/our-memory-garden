"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";

const covers = new Map<Element, () => void>();
let observer: IntersectionObserver | undefined;

function watchCover(element: Element, reveal: () => void) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (isIntersecting) covers.get(target)?.();
      }
    },
    { rootMargin: "180px 0px" },
  );
  covers.set(element, reveal);
  observer.observe(element);
  return () => {
    covers.delete(element);
    observer?.unobserve(element);
    if (covers.size === 0) {
      observer?.disconnect();
      observer = undefined;
    }
  };
}

export function DeferredCardCover(props: ComponentProps<"img">) {
  const placeholder = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState<"near" | number>();

  useEffect(() => {
    const element = placeholder.current;
    if (!element) return;
    const link = element.closest("a");
    const reveal = () => setVisible((current) => current ?? "near");
    const revealOnFocus = () =>
      setVisible(Math.ceil(element.getBoundingClientRect().width) || "near");
    if (link?.contains(document.activeElement)) {
      revealOnFocus();
      return;
    }
    if (typeof IntersectionObserver === "undefined") {
      reveal();
      return;
    }
    const stop = watchCover(element, reveal);
    link?.addEventListener("focusin", revealOnFocus);
    return () => {
      stop();
      link?.removeEventListener("focusin", revealOnFocus);
    };
  }, [visible]);

  return visible ? (
    <img
      {...props}
      loading={typeof visible === "number" ? "eager" : props.loading}
      sizes={typeof visible === "number" ? visible + "px" : props.sizes}
    />
  ) : (
    <>
      <span className="garden-card-image-placeholder" ref={placeholder} />
      <noscript>
        <img {...props} />
      </noscript>
    </>
  );
}
