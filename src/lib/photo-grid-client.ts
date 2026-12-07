import type { GridPhotoBatch } from "./photo-grid";

export async function fetchGridBatch(
  url: string,
  offset: number,
  signal?: AbortSignal,
) {
  const deadline = AbortSignal.timeout(20_000);
  try {
    const response = await fetch(url + "&offset=" + offset, {
      signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data)
      throw Error(
        typeof data?.error === "string"
          ? data.error
          : "Could not load photos. Try again.",
      );
    return data as GridPhotoBatch;
  } catch (error) {
    if (deadline.aborted && !signal?.aborted)
      throw Error("Loading photos took too long. Try again.");
    if (error instanceof TypeError)
      throw Error(
        "Could not load photos. Check your connection and try again.",
      );
    throw error;
  }
}
