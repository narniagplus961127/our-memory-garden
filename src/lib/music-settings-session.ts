import type { MusicSettings } from "./music";

type Draft = Pick<MusicSettings, "enabled" | "title" | "volume">;
type RequestMusic = (
  body?: Record<string, unknown>,
  signal?: AbortSignal,
) => Promise<MusicSettings>;
export class MusicSettingsSession {
  private listeners = new Set<() => void>();
  private request?: AbortController;
  private state: {
    saved: MusicSettings | null;
    draft: Draft;
    busy: boolean;
    error: string;
    conflict: boolean;
    notice: string;
  } = {
    saved: null,
    draft: { enabled: false, title: "", volume: 0.2 },
    busy: false,
    error: "",
    conflict: false,
    notice: "",
  };
  private api: RequestMusic;
  constructor(api: RequestMusic) {
    this.api = api;
  }
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private patch(next: Partial<typeof this.state>) {
    this.state = { ...this.state, ...next };
    this.listeners.forEach((listener) => listener());
  }
  edit(next: Partial<Draft>) {
    this.patch({ draft: { ...this.state.draft, ...next }, notice: "" });
  }
  dismissNotice() {
    this.patch({ notice: "" });
  }
  adopt(saved: MusicSettings) {
    const previous = this.state.saved;
    if (previous && saved.version < previous.version) return;
    const draft = { ...this.state.draft };
    for (const key of ["enabled", "title", "volume"] as const) {
      if (!previous || draft[key] === previous[key])
        Object.assign(draft, { [key]: saved[key] });
    }
    this.patch({ saved, draft, conflict: false, error: "" });
  }
  async load() {
    this.request?.abort();
    const request = new AbortController();
    this.request = request;
    this.patch({ busy: true, error: "", notice: "" });
    try {
      const saved = await this.api(undefined, request.signal);
      if (!request.signal.aborted) {
        const reloading = Boolean(this.state.saved);
        this.adopt(saved);
        if (reloading)
          this.patch({
            notice:
              "Latest settings loaded. Your unsaved changes were kept. Review and save when ready.",
          });
      }
    } catch (cause) {
      if (!request.signal.aborted)
        this.patch({
          error:
            cause instanceof Error
              ? cause.message
              : "Could not load music settings. Please retry.",
        });
    } finally {
      if (!request.signal.aborted) this.patch({ busy: false });
    }
  }
  async save() {
    const { saved, draft, busy, conflict } = this.state;
    if (!saved || busy || conflict) return;
    const request = new AbortController();
    this.request = request;
    this.patch({ busy: true, error: "", notice: "" });
    try {
      const next = await this.api(
        { action: "save", ...draft, version: saved.version },
        request.signal,
      );
      if (!request.signal.aborted) {
        this.adopt(next);
        this.patch({ notice: "Music settings saved" });
      }
    } catch (cause) {
      if (!request.signal.aborted)
        this.patch({
          error:
            cause instanceof Error
              ? cause.message
              : "Could not save music settings. Please retry.",
          conflict:
            typeof cause === "object" &&
            cause !== null &&
            "status" in cause &&
            cause.status === 409,
        });
    } finally {
      if (!request.signal.aborted) this.patch({ busy: false });
    }
  }
  cancel() {
    this.request?.abort();
    this.patch({ busy: false });
  }
}
