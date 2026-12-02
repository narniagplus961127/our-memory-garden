import { requestMusic } from "./music-client";
import type { MusicSettings } from "./music";
import type { MusicUploadTransport } from "./music-upload";

export const musicUploadTransport: MusicUploadTransport = {
  initiate: (file, version, signal) =>
    requestMusic(
      { action: "upload", name: file.name, size: file.size, version },
      signal,
    ),
  complete: (id, signal) =>
    requestMusic<MusicSettings>({ action: "complete", id }, signal),
  transfer: (url, file, signal, progress) =>
    new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const abort = () => xhr.abort();
      const cleanup = () => signal.removeEventListener("abort", abort);
      xhr.open("PUT", url);
      xhr.setRequestHeader("Content-Type", "audio/mpeg");
      xhr.timeout = 180000;
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable)
          progress(Math.round((event.loaded / event.total) * 100));
      };
      xhr.onload = () => {
        cleanup();
        if (xhr.status >= 200 && xhr.status < 300) resolve();
        else
          reject(new Error("Upload failed. Check your connection and retry."));
      };
      xhr.onerror = () => {
        cleanup();
        reject(new Error("Upload failed. Check your connection and retry."));
      };
      xhr.ontimeout = () => {
        cleanup();
        reject(new Error("Upload timed out. Please retry."));
      };
      xhr.onabort = () => {
        cleanup();
        reject(new DOMException("Upload stopped", "AbortError"));
      };
      signal.addEventListener("abort", abort, { once: true });
      if (signal.aborted) {
        cleanup();
        reject(new DOMException("Upload stopped", "AbortError"));
        return;
      }
      xhr.send(file);
    }),
};
