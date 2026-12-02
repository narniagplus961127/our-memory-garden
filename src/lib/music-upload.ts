import type { MusicSettings } from "./music";

type Remote = { id: string; uploadUrl: string };
export type MusicUploadTransport = {
  initiate: (
    file: File,
    version: number,
    signal: AbortSignal,
  ) => Promise<Remote>;
  transfer: (
    url: string,
    file: File,
    signal: AbortSignal,
    progress: (value: number) => void,
  ) => Promise<void>;
  complete: (id: string, signal: AbortSignal) => Promise<MusicSettings>;
};
export type MusicUploadSnapshot = {
  phase:
    | "Idle"
    | "Starting"
    | "Uploading"
    | "Finishing"
    | "Ready"
    | "Error"
    | "Cancelled";
  name: string;
  progress: number;
  busy: boolean;
  canRetry: boolean;
  error: string;
  result: MusicSettings | null;
};
const empty: MusicUploadSnapshot = {
  phase: "Idle",
  name: "",
  progress: 0,
  busy: false,
  canRetry: false,
  error: "",
  result: null,
};

export class MusicUpload {
  private owner: string | null = null;
  private file?: File;
  private remote?: Remote;
  private transferred = false;
  private version = 0;
  private request?: AbortController;
  private state = empty;
  private listeners = new Set<() => void>();
  private transport: MusicUploadTransport;
  private maxBytes: number;
  constructor(transport: MusicUploadTransport, maxBytes: number) {
    this.transport = transport;
    this.maxBytes = maxBytes;
  }
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private patch(next: Partial<MusicUploadSnapshot>) {
    this.state = { ...this.state, ...next };
    this.listeners.forEach((listener) => listener());
  }
  bindAccount(account: string) {
    if (this.owner && this.owner !== account) this.stop();
    this.owner = account;
  }
  start(account: string, file: File, version: number) {
    this.bindAccount(account);
    if (this.state.busy) return;
    this.request?.abort();
    this.file = undefined;
    this.remote = undefined;
    this.transferred = false;
    this.state = { ...empty, name: file.name };
    if (
      !file.name.trim() ||
      file.name.length > 200 ||
      !/\.mp3$/i.test(file.name) ||
      file.size < 10 ||
      file.size > this.maxBytes
    ) {
      this.patch({ phase: "Error", error: "Choose an MP3 file up to 15 MB." });
      return;
    }
    this.file = file;
    this.version = version;
    void this.run();
  }
  retry() {
    if (!this.state.canRetry || this.state.busy || !this.file) return;
    if (!this.transferred) this.remote = undefined;
    void this.run();
  }
  private async run() {
    const file = this.file;
    if (!file) return;
    const request = new AbortController();
    this.request = request;
    this.patch({
      phase: this.transferred ? "Finishing" : "Starting",
      busy: true,
      canRetry: false,
      error: "",
    });
    try {
      if (!this.remote) {
        const remote = await this.transport.initiate(
          file,
          this.version,
          request.signal,
        );
        if (request.signal.aborted) return;
        this.remote = remote;
      }
      if (!this.transferred) {
        this.patch({ phase: "Uploading", progress: 0 });
        await this.transport.transfer(
          this.remote.uploadUrl,
          file,
          request.signal,
          (progress) => {
            if (!request.signal.aborted) this.patch({ progress });
          },
        );
        if (request.signal.aborted) return;
        this.transferred = true;
      }
      this.patch({ phase: "Finishing", progress: 100 });
      const result = await this.transport.complete(
        this.remote.id,
        request.signal,
      );
      if (request.signal.aborted) return;
      this.file = undefined;
      this.remote = undefined;
      this.patch({ phase: "Ready", busy: false, result });
    } catch (cause) {
      if (request.signal.aborted) return;
      const status =
        typeof cause === "object" && cause !== null && "status" in cause
          ? cause.status
          : undefined;
      const canRetry = ![400, 401, 403, 409, 413, 429].includes(Number(status));
      if (!canRetry) this.file = undefined;
      this.patch({
        phase: "Error",
        busy: false,
        canRetry,
        error:
          cause instanceof Error
            ? cause.message
            : "Upload failed. Check your connection and retry.",
      });
    }
  }
  cancel() {
    this.request?.abort();
    this.file = undefined;
    this.remote = undefined;
    this.transferred = false;
    this.patch({
      phase: "Cancelled",
      busy: false,
      canRetry: false,
      error:
        "Upload stopped. If it was finishing, reload music settings to check the current song.",
    });
  }
  clear() {
    if (!this.state.busy) {
      this.file = undefined;
      this.remote = undefined;
      this.patch(empty);
    }
  }
  stop(account?: string) {
    if (account && account !== this.owner) return;
    this.request?.abort();
    this.file = undefined;
    this.remote = undefined;
    this.transferred = false;
    this.owner = null;
    this.patch(empty);
  }
}
