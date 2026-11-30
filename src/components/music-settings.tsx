"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Toast } from "./toast";
import { MAX_MUSIC_BYTES, type MusicSettings as Settings } from "@/lib/music";

async function request(body?: Record<string, unknown>) {
  const response = await fetch(
    "/api/admin/music",
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not update music.");
  return data;
}

export function MusicSettings() {
  const [data, setData] = useState<Settings | null>(null);
  const [title, setTitle] = useState("告白氣球 — 周杰倫");
  const [enabled, setEnabled] = useState(false);
  const [volume, setVolume] = useState(0.2);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const upload = useRef(false);
  useEffect(() => {
    let cancelled = false;
    request()
      .then((next: Settings) => {
        if (cancelled) return;
        setData(next);
        setTitle(next.title);
        setVolume(next.volume);
        setEnabled(next.enabled);
      })
      .catch((cause) => {
        if (!cancelled) setError(cause.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (upload.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  async function choose(file: File | undefined) {
    if (!file || !data || busy) return;
    setError("");
    setNotice("");
    if (
      !/\.mp3$/i.test(file.name) ||
      file.size < 10 ||
      file.size > MAX_MUSIC_BYTES
    ) {
      setError("Choose an MP3 file up to 15 MB.");
      return;
    }
    setBusy("Uploading song… Keep this page open until it finishes.");
    upload.current = true;
    try {
      const pending = await request({
        action: "upload",
        name: file.name,
        size: file.size,
        version: data.version,
      });
      const response = await fetch(pending.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": "audio/mpeg" },
        body: file,
      });
      if (!response.ok)
        throw new Error(
          "Upload failed. Your previous song is unchanged. Choose the file to retry.",
        );
      setBusy("Finishing song upload…");
      const next: Settings = await request({
        action: "complete",
        id: pending.id,
      });
      setData(next);
      setNotice(
        "Song uploaded. Enable website music and save when you’re ready.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not upload the song.",
      );
    } finally {
      setBusy("");
      upload.current = false;
    }
  }
  async function save(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;
    setBusy("Saving…");
    setError("");
    try {
      setData(
        await request({
          action: "save",
          enabled,
          title,
          volume,
          version: data.version,
        }),
      );
      setNotice("Music settings saved");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not save music.",
      );
    } finally {
      setBusy("");
    }
  }
  return (
    <div style={{ maxWidth: 720 }}>
      <p className="muted">
        A little soundtrack for the garden. Music continues between public
        pages; the admin area stays quiet.
      </p>
      <form onSubmit={save} className="settings-card">
        <fieldset
          disabled={!data || !!busy}
          style={{
            border: 0,
            padding: 0,
            margin: 0,
            display: "grid",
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
                void choose(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            <small className="muted">
              MP3 · up to 15 MB. Upload a recording you have permission to use.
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
              onChange={(event) => setTitle(event.target.value)}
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
              onChange={(event) => setEnabled(event.target.checked)}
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
              onChange={(event) => setVolume(Number(event.target.value))}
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
            style={{ justifySelf: "start" }}
          >
            Save music settings
          </Button>
        </fieldset>
        {busy && (
          <p role="status" style={{ marginTop: 16 }}>
            {busy}
          </p>
        )}
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {notice && <Toast message={notice} onDismiss={() => setNotice("")} />}
    </div>
  );
}
