"use client";

import { useEffect, useState } from "react";

export function musicControlsHost(document: Document) {
  return document.querySelector<HTMLElement>(
    '#garden-music-slot[data-music-ready="true"]',
  );
}

export function MusicSlot() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <div
      id="garden-music-slot"
      className="public-header-music-slot"
      data-music-ready={ready ? "true" : undefined}
    />
  );
}
