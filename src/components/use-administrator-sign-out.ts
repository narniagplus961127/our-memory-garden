"use client";

import { useEffect, useRef, useState } from "react";
import { usePhotoUploadQueue } from "./photo-uploads";
import { useMusicUploader } from "./music-uploads";

export function useAdministratorSignOut(accountId: string) {
  const uploads = usePhotoUploadQueue();
  const musicUpload = useMusicUploader();
  const pending = useRef(false);
  const [ready, setReady] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [hasUnfinishedUploads, setHasUnfinishedUploads] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setReady(true), []);

  async function confirm() {
    if (pending.current) return;
    pending.current = true;
    setConfirming(false);
    setBusy(true);
    setError("");
    uploads.stop(accountId);
    musicUpload.stop(accountId);
    try {
      // Recovery code is only needed when an administrator actually signs out.
      const { signOutEditors } = await import("@/lib/editor-recovery");
      const response = await fetch("/api/auth/sign-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!response.ok) throw new Error();
      signOutEditors(accountId);
      window.location.assign("/login");
    } catch {
      pending.current = false;
      setBusy(false);
      setError("Could not sign out. Check your connection and retry.");
    }
  }
  function request() {
    if (!ready || pending.current) return;
    const music = musicUpload.getSnapshot();
    setHasUnfinishedUploads(
      Boolean(uploads.getSnapshot().unfinished || music.busy || music.canRetry),
    );
    setError("");
    setConfirming(true);
  }
  return {
    ready,
    confirming,
    hasUnfinishedUploads,
    busy,
    error,
    request,
    confirm,
    cancel: () => setConfirming(false),
  };
}
