"use client";
import { Music2, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { Button } from "./ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import styles from "./garden-music.module.css";
export function GardenMusicControls({
  expanded,
  setExpanded,
  playing,
  failure,
  title,
  volume,
  onPlay,
  onPause,
  onVolume,
}: {
  expanded: boolean;
  setExpanded: (value: boolean) => void;
  playing: boolean;
  failure: string;
  title: string;
  volume: number;
  onPlay: () => void;
  onPause: () => void;
  onVolume: (value: number) => void;
}) {
  return (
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
          <strong>{title}</strong>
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
              onPause();
            } else {
              onPlay();
            }
          }}
        >
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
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
              onVolume(next);
            }}
          />
        </div>
        {!playing && <small>Tap play to listen.</small>}
        {failure && <small role="status">{failure}</small>}
      </PopoverContent>
    </Popover>
  );
}
