"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Music2, X } from "lucide-react";
import { MusicUpload } from "@/lib/music-upload";
import { musicUploadTransport } from "@/lib/music-upload-transport";
import { MAX_MUSIC_BYTES } from "@/lib/music";
import { logoutSignal } from "@/lib/session-events";
import { registerUploadActivity } from "@/lib/upload-activity";
import { Button } from "./ui/button";
import styles from "./music-uploads.module.css";

const UploadContext = createContext<MusicUpload | null>(null);
const AccountContext = createContext<string | null>(null);
let browserUpload: MusicUpload | undefined;
function musicUpload() {
  const create = () => new MusicUpload(musicUploadTransport, MAX_MUSIC_BYTES);
  return typeof window === "undefined"
    ? create()
    : (browserUpload ??= create());
}
export function useMusicUploader() {
  const upload = useContext(UploadContext);
  if (!upload) throw new Error("Music upload provider is missing.");
  return upload;
}
export function useMusicUpload() {
  const upload = useMusicUploader();
  const account = useContext(AccountContext);
  const snapshot = useSyncExternalStore(
    upload.subscribe,
    upload.getSnapshot,
    upload.getSnapshot,
  );
  return {
    upload,
    snapshot,
    start: (file: File, version: number) => {
      if (account) upload.start(account, file, version);
    },
  };
}
export function MusicUploadAccount({
  accountId,
  children,
}: {
  accountId: string;
  children: ReactNode;
}) {
  const [upload] = useState(musicUpload);
  useEffect(() => {
    upload.bindAccount(accountId);
    registerUploadActivity("music", {
      hasUnfinished: () => {
        const { busy, canRetry } = upload.getSnapshot();
        return busy || canRetry;
      },
      stop: (id) => upload.stop(id),
    });
  }, [upload, accountId]);
  return (
    <UploadContext.Provider value={upload}>
      <AccountContext.Provider value={accountId}>
        {children}
      </AccountContext.Provider>
    </UploadContext.Provider>
  );
}
function UploadStatus() {
  const { upload, snapshot } = useMusicUpload();
  const path = usePathname();
  useEffect(() => {
    if (!snapshot.busy && !snapshot.canRetry) return;
    function warn(event: BeforeUnloadEvent) {
      const current = upload.getSnapshot();
      if (!current.busy && !current.canRetry) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [upload, snapshot.busy, snapshot.canRetry]);
  useEffect(() => {
    const local = (event: Event) =>
      upload.stop((event as CustomEvent<string>).detail);
    const otherTab = (event: StorageEvent) => {
      if (event.key !== logoutSignal || !event.newValue) return;
      try {
        const value = JSON.parse(event.newValue);
        if (typeof value.accountId === "string") upload.stop(value.accountId);
      } catch {
        /* Invalid browser storage is ignored. */
      }
    };
    window.addEventListener(logoutSignal, local);
    window.addEventListener("storage", otherTab);
    return () => {
      window.removeEventListener(logoutSignal, local);
      window.removeEventListener("storage", otherTab);
    };
  }, [upload]);
  if (snapshot.phase === "Idle" || !/^\/admin(\/|$)/.test(path)) return null;
  const message =
    snapshot.phase === "Ready"
      ? "Song uploaded. Review your music settings."
      : snapshot.phase === "Starting"
        ? "Preparing upload…"
        : snapshot.phase === "Uploading"
          ? `Uploading song… ${snapshot.progress}%`
          : snapshot.phase === "Finishing"
            ? "Finishing song upload…"
            : snapshot.error;
  return (
    <section className={styles.panel} aria-label="Song upload">
      <div className={styles.heading}>
        <Music2 aria-hidden="true" size={18} />
        <strong>Song upload</strong>
        {!snapshot.busy && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Dismiss song upload"
            onClick={() => upload.clear()}
          >
            <X aria-hidden="true" />
          </Button>
        )}
      </div>
      <p className={styles.filename} title={snapshot.name}>
        {snapshot.name}
      </p>
      <p role={snapshot.phase === "Error" ? "alert" : "status"}>{message}</p>
      {snapshot.phase === "Uploading" && (
        <progress
          aria-label="Song upload progress"
          max={100}
          value={snapshot.progress}
        />
      )}
      {snapshot.busy && (
        <small>You can browse other admin pages. Keep this tab open.</small>
      )}
      <div className={styles.actions}>
        {snapshot.busy && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => upload.cancel()}
          >
            Cancel upload
          </Button>
        )}
        {snapshot.canRetry && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => upload.retry()}
          >
            Retry upload
          </Button>
        )}
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/settings/music">Music settings</Link>
        </Button>
      </div>
    </section>
  );
}
export function MusicUploadActivity() {
  const [upload] = useState(musicUpload);
  return (
    <UploadContext.Provider value={upload}>
      <UploadStatus />
    </UploadContext.Provider>
  );
}
