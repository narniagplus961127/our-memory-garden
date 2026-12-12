export type MusicPlaybackResult = "playing" | "blocked" | "failed";

// Call play synchronously inside the gesture handler: waiting for a timer or
// request first can lose the browser's transient user activation on mobile.
export function startMusicAutoplay({
  target,
  play,
  isPaused,
  isPlaying,
}: {
  target: Document;
  play: () => Promise<MusicPlaybackResult>;
  isPaused: () => boolean;
  isPlaying: () => boolean;
}) {
  let disposed = false;
  let pending = false;
  let blocked = false;

  const removeListeners = () => {
    target.removeEventListener("click", interact, true);
    target.removeEventListener("touchend", interact, true);
    target.removeEventListener("keydown", interact, true);
  };

  async function attempt() {
    if (disposed || pending) return;
    if (isPaused() || isPlaying()) {
      removeListeners();
      return;
    }
    pending = true;
    try {
      const result = await play();
      if (disposed) return;
      blocked = result === "blocked";
      if (!blocked) removeListeners();
    } finally {
      pending = false;
    }
  }

  function interact(event: Event) {
    if (!blocked || !event.isTrusted) return;
    if (event.type === "keydown") {
      const key = event as KeyboardEvent;
      if (
        key.repeat ||
        key.ctrlKey ||
        key.metaKey ||
        key.altKey ||
        (key.key !== "Enter" && key.key !== " ")
      )
        return;
    }
    void attempt();
  }

  // Capture before menu/link handlers can stop propagation or navigate. These
  // listeners never prevent scrolling, links, or the visitor's chosen action.
  target.addEventListener("click", interact, true);
  target.addEventListener("touchend", interact, {
    capture: true,
    passive: true,
  });
  target.addEventListener("keydown", interact, true);
  void attempt();

  return () => {
    disposed = true;
    removeListeners();
  };
}
