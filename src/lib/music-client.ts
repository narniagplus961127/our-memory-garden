export class MusicRequestError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

export async function requestMusic<T>(
  body?: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<T> {
  const request = new AbortController();
  const abort = () => request.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) request.abort();
  const timer = setTimeout(abort, body?.action === "complete" ? 120000 : 30000);
  try {
    const response = await fetch("/api/admin/music", {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: request.signal,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok)
      throw new MusicRequestError(
        data?.error || "Could not update music. Please retry.",
        response.status,
      );
    if (!data)
      throw new MusicRequestError(
        "The response was interrupted. Please retry.",
      );
    return data;
  } catch (cause) {
    if (request.signal.aborted && !signal?.aborted)
      throw new MusicRequestError(
        "The request timed out. Check your connection and retry.",
      );
    throw cause;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
