"use client";
import { createElement, useEffect, useRef, type HTMLAttributes } from "react";
import { observeBlockReveal } from "@/lib/block-motion";
export function AnimatedBlock({
  as = "div",
  animation = "fade-in",
  editing = false,
  ...props
}: HTMLAttributes<HTMLElement> & {
  as?: "div" | "figure" | "header" | "section";
  animation?: "none" | "fade-in";
  editing?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    delete element.dataset.motion;
    if (editing || animation === "none") return;
    return observeBlockReveal(element);
  }, [animation, editing]);
  return createElement(as, {
    ...props,
    ref,
    "data-animation": editing ? "none" : animation,
  });
}
