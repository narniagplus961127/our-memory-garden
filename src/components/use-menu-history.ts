"use client";

import { useEffect, useRef, useState } from "react";

const menuHistoryKey = "__gardenMenu";

export function useMenuHistory() {
  const [open, setOpen] = useState(false);
  const entry = useRef<string | null>(null);
  const closing = useRef(false);
  const afterClose = useRef<(() => void) | null>(null);

  useEffect(() => {
    const restored = window.history.state?.[menuHistoryKey];
    if (typeof restored === "string") {
      entry.current = restored;
      setOpen(true);
    }
    function restore() {
      const next = afterClose.current;
      afterClose.current = null;
      closing.current = Boolean(next);
      setOpen(
        entry.current !== null &&
          window.history.state?.[menuHistoryKey] === entry.current,
      );
      // Next also restores its route during this popstate event. Navigate in
      // the next task so a later-registered router listener cannot overwrite it.
      if (next)
        window.setTimeout(() => {
          closing.current = false;
          next();
        }, 0);
    }
    window.addEventListener("popstate", restore);
    return () => {
      window.removeEventListener("popstate", restore);
      afterClose.current = null;
    };
  }, []);

  function closeMenu(next?: () => void) {
    if (closing.current) return;
    setOpen(false);
    if (
      entry.current !== null &&
      window.history.state?.[menuHistoryKey] === entry.current
    ) {
      // Consume only our same-URL entry before following a link, so Back does
      // not return to a duplicate page or unexpectedly reopen the old menu.
      closing.current = true;
      afterClose.current = next ?? null;
      window.history.back();
    } else next?.();
  }

  function onOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      closeMenu();
      return;
    }
    if (closing.current || open) return;
    const token = crypto.randomUUID();
    window.history.pushState(
      { ...window.history.state, [menuHistoryKey]: token },
      "",
    );
    entry.current = token;
    setOpen(true);
  }

  return { open, onOpenChange, closeMenu };
}
