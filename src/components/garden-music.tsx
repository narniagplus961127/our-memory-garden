"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { Music2, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { Button } from "./ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import {
  isPublicMusicPath,
  prepareMusicTrack,
  type MusicSettings,
} from "@/lib/music";
import styles from "./garden-music.module.css";
import { musicControlsHost } from "./music-slot";
import {
  startMusicAutoplay,
  type MusicPlaybackResult,
} from "@/lib/music-autoplay";

type Preferences = { paused?: boolean; volume?: number };
const preferenceKey = "garden-music-v1";
function preferences(): Preferences {
  try {
    const value = JSON.parse(localStorage.getItem(preferenceKey) || "{}");
    return value && typeof value === "object" && !Array.isArray(value)
      ? value
      : {};
  } catch {
    return {};
  }
}
function remember(next: Preferences) {
  try {
    localStorage.setItem(
      preferenceKey,
      JSON.stringify({ ...preferences(), ...next }),
    );
  } catch {
    /* Playback remains usable when browser storage is unavailable. */
  }
}

export function GardenMusic() {
  const pathname = usePathname();
  const publicPage = isPublicMusicPath(pathname);
  const router = useRouter();
  const audio = useRef<HTMLAudioElement>(null);
  const [settings, setSettings] = useState<MusicSettings | null>(null);
  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [volume, setVolume] = useState(0.2);
  const [failure, setFailure] = useState("");
  const [controlsHost, setControlsHost] = useState<HTMLElement | null>(null);
  const ready = publicPage && settings?.enabled && settings.trackId;

  useEffect(() => {
    if (!publicPage) return;
    // Streamed navigation replaces the header. Move controls to its current slot,
    // while the audio element remains in the root layout and keeps playing.
    const syncHost = () => {
      // A streamed header may exist before it hydrates. Inserting the portal
      // into that server-rendered empty slot early would invalidate hydration.
      const host = musicControlsHost(document);
      setControlsHost((current) => (current === host ? current : host));
    };
    syncHost();
    const observer = new MutationObserver(syncHost);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-music-ready"],
    });
    return () => observer.disconnect();
  }, [publicPage]);

  useEffect(() => {
    if (!publicPage) return;
    const controller = new AbortController();
    fetch("/api/music", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((next: MusicSettings | null) => {
        if (controller.signal.aborted) return;
        setSettings(next);
        const saved = preferences().volume;
        setVolume(
          typeof saved === "number" && saved >= 0 && saved <= 1
            ? saved
            : (next?.volume ?? 0.2),
        );
      })
      .catch(() => {});
    return () => controller.abort();
  }, [publicPage]);

  const play = useCallback(
    async (manual = false): Promise<MusicPlaybackResult> => {
      const element = audio.current;
      if (!element) return "failed";
      setFailure("");
      // Keep preload="none" until playback is actually requested.
      if (settings?.trackId) prepareMusicTrack(element, settings.trackId);
      if (manual) remember({ paused: false });
      try {
        await element.play();
        return "playing";
      } catch (error) {
        if (
          element !== audio.current ||
          (error instanceof DOMException && error.name === "AbortError")
        )
          return "failed";
        if (error instanceof DOMException && error.name === "NotAllowedError")
          return "blocked";
        setFailure("Music is unavailable. Tap play to retry.");
        return "failed";
      }
    },
    [settings?.trackId],
  );

  useEffect(() => {
    const element = audio.current;
    if (!ready || !element) return;
    element.volume = volume;
  }, [ready, volume]);

  useEffect(() => {
    const element = audio.current;
    if (!ready || !element) return;
    const stopAutoplay = startMusicAutoplay({
      target: document,
      play,
      isPaused: () => preferences().paused === true,
      isPlaying: () => !element.paused,
    });
    return () => {
      stopAutoplay();
      element.pause();
    };
  }, [ready, play]);

  useEffect(() => {
    if (!ready) return;
    // Saved rich text and image links can be plain anchors. Keep their internal
    // navigation in this layout so the audio element survives the page change.
    function navigate(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      )
        return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (
        !link ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self")
      )
        return;
      const destination = new URL(link.href);
      if (
        destination.origin !== location.origin ||
        !isPublicMusicPath(destination.pathname) ||
        (destination.pathname === location.pathname &&
          destination.search === location.search)
      )
        return;
      event.preventDefault();
      router.push(destination.pathname + destination.search + destination.hash);
    }
    document.addEventListener("click", navigate);
    return () => document.removeEventListener("click", navigate);
  }, [ready, router]);

  useEffect(() => {
    setExpanded(false);
  }, [ready, pathname]);

  if (!ready) return null;
  const controls = (
    <aside
      className={styles.player}
      data-docked={Boolean(controlsHost)}
      aria-label="Garden music"
    >
      <Popover open={expanded} onOpenChange={setExpanded}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="primary"
            size="icon"
            className={styles.trigger}
            aria-label="Music controls"
            title={failure || (playing ? "Music is playing" : "Music controls")}
            data-playing={playing}
            data-error={Boolean(failure)}
          >
            <Music2 aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="start"
          sideOffset={10}
          collisionPadding={14}
          className={styles.details}
          aria-label="Music controls"
        >
          <div className={styles.heading}>
            <strong>{settings.title}</strong>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close music controls"
              onClick={() => setExpanded(false)}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
          <Button
            type="button"
            variant="primary"
            aria-label={playing ? "Pause music" : "Play music"}
            onClick={() => {
              if (playing) {
                audio.current?.pause();
                remember({ paused: true });
              } else {
                if (audio.current?.error) {
                  audio.current.removeAttribute("src");
                  audio.current.load();
                }
                void play(true);
              }
            }}
          >
            {playing ? (
              <Pause aria-hidden="true" />
            ) : (
              <Play aria-hidden="true" />
            )}
            {playing ? "Pause music" : "Play music"}
          </Button>
          <div className={styles.volume}>
            {volume === 0 ? (
              <VolumeX aria-hidden="true" size={18} />
            ) : (
              <Volume2 aria-hidden="true" size={18} />
            )}
            <label htmlFor="garden-music-volume" className="sr-only">
              Music volume
            </label>
            <input
              id="garden-music-volume"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(event) => {
                const next = Number(event.target.value);
                setVolume(next);
                remember({ volume: next });
              }}
            />
          </div>
          {!playing && <small>Tap play to listen.</small>}
          {failure && <small role="status">{failure}</small>}
        </PopoverContent>
      </Popover>
    </aside>
  );
  return (
    <>
      <audio
        ref={audio}
        loop
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setFailure("Music is unavailable. Tap play to retry.");
        }}
      />
      {controlsHost ? createPortal(controls, controlsHost) : controls}
    </>
  );
}
