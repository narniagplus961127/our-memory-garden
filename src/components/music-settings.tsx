"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Toast } from "./toast";
import { MusicSettingsSession } from "@/lib/music-settings-session";
import { requestMusic } from "@/lib/music-client";
import type { MusicSettings as Settings } from "@/lib/music";
import { useMusicUpload } from "./music-uploads";
import { FormSkeleton } from "./loading-skeletons";

export function MusicSettings() {
  const [session] = useState(
    () =>
      new MusicSettingsSession((body, signal) =>
        requestMusic<Settings>(body, signal),
      ),
  );
  const state = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  );
  const { snapshot: song, start } = useMusicUpload();
  const {
    saved: data,
    draft: { title, enabled, volume },
    error,
    notice,
  } = state;
  const busy = state.busy || song.busy;
  useEffect(() => {
    void session.load();
    return () => session.cancel();
  }, [session]);
  useEffect(() => {
    if (song.result) session.adopt(song.result);
  }, [session, song.result]);
  return (
    <div style={{ maxWidth: 720 }}>
      <p className="muted">
        A little soundtrack for the garden. Music continues between public
        pages; the admin area stays quiet.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!song.busy) void session.save();
        }}
        className="settings-card"
      >
        {!data && !error && (
          <FormSkeleton bare label="Loading music settings…" />
        )}
        <fieldset
          disabled={!data || !!busy}
          style={{
            border: 0,
            padding: 0,
            margin: 0,
            display: !data && !error ? "none" : "grid",
            gap: 24,
            minWidth: 0,
          }}
        >
          <div className="field">
            <Label htmlFor="music-file">Song file</Label>
            {data?.filename && <p>{data.filename}</p>}
            <Input
              id="music-file"
              type="file"
              accept="audio/mpeg,.mp3"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file && data && !busy) start(file, data.version);
                event.target.value = "";
              }}
            />
            <small className="muted">
              MP3 · up to 15 MB. Uploads continue while you browse admin pages.
              Use a recording you have permission to share.
            </small>
            {data?.trackId && (
              <audio
                controls
                preload="none"
                src={"/api/admin/music/audio?track=" + data.trackId}
                style={{ width: "100%", marginTop: 12 }}
                aria-label="Preview current song"
              />
            )}
          </div>
          <div className="field">
            <Label htmlFor="music-title">Song title</Label>
            <Input
              id="music-title"
              value={title}
              maxLength={200}
              required
              onChange={(event) => session.edit({ title: event.target.value })}
            />
          </div>
          <label style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <input
              type="checkbox"
              style={{
                width: 20,
                height: 20,
                minHeight: 20,
                padding: 0,
                flexShrink: 0,
              }}
              checked={enabled}
              disabled={!data?.trackId}
              onChange={(event) =>
                session.edit({ enabled: event.target.checked })
              }
            />
            <span>Enable website music</span>
          </label>
          <div className="field">
            <Label htmlFor="music-default-volume">
              Starting volume · {Math.round(volume * 100)}%
            </Label>
            <input
              id="music-default-volume"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(event) =>
                session.edit({ volume: Number(event.target.value) })
              }
            />
          </div>
          <p className="muted">
            The song loops and tries to play automatically. If a browser blocks
            sound, visitors can tap Play. Their pause and volume choices are
            remembered. Changes may take up to a minute to appear on a new
            visit.
          </p>
          <Button
            variant="primary"
            type="submit"
            disabled={state.conflict}
            style={{ justifySelf: "start" }}
          >
            Save music settings
          </Button>
        </fieldset>
        {state.busy && data && (
          <p role="status" style={{ marginTop: 16 }}>
            Updating music settings…
          </p>
        )}
        {(error || state.conflict) && !state.busy && (
          <div style={{ marginTop: 16 }}>
            {state.conflict && (
              <p className="muted">
                Settings changed elsewhere. Reload the latest settings to review
                them. Your unsaved edits will be kept.
              </p>
            )}
            <Button
              type="button"
              variant="outline"
              disabled={song.busy}
              onClick={() => void session.load()}
            >
              {data ? "Reload latest settings" : "Retry loading settings"}
            </Button>
          </div>
        )}
        {data && !error && (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            style={{ marginTop: 16 }}
            onClick={() => void session.load()}
          >
            Reload saved settings
          </Button>
        )}
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <Toast message={notice} onDismiss={() => session.dismissNotice()} />
      )}
    </div>
  );
}
