"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export function AdminMobileMenu({
  children,
  pathname,
}: {
  children: ReactNode;
  pathname: string;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const navigationId = useId();
  function close() {
    if (menu.current) menu.current.open = false;
    setOpen(false);
  }
  useEffect(() => {
    if (menu.current) menu.current.open = false;
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  return (
    <details
      ref={menu}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      onKeyDown={(event) => {
        if (event.key === "Escape" && menu.current?.open) {
          event.preventDefault();
          event.stopPropagation();
          close();
          summary.current?.focus();
        }
      }}
    >
      <summary
        ref={summary}
        role="button"
        aria-label={
          open ? "Close administration menu" : "Open administration menu"
        }
        aria-expanded={open}
        aria-controls={navigationId}
      >
        ☰
      </summary>
      <nav
        id={navigationId}
        aria-label="Mobile administration"
        onClick={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest("a[href]")
          )
            close();
        }}
      >
        {children}
      </nav>
    </details>
  );
}
