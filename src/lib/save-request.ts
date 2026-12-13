export class SaveDeadlineError extends Error {
  constructor() {
    super(
      "Could not confirm the save in time. Your changes are kept. Retry to check the saved version.",
    );
    this.name = "SaveDeadlineError";
  }
}

// Bound the entire response, including JSON reading, rather than just headers.
// Do not automatically replay writes: the first request may have committed.
export async function saveRequest(
  path: string,
  init: RequestInit = {},
  timeout = 30000,
) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      (async () => {
        const response = await fetch(path, {
          ...init,
          signal: controller.signal,
          cache: "no-store",
        });
        const result = await response.json().catch((error) => {
          if (controller.signal.aborted) throw new SaveDeadlineError();
          throw new Error(
            "Could not confirm the save. Keep this editor open and try again.",
          );
        });
        return { response, result };
      })(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new SaveDeadlineError());
          controller.abort();
        }, timeout);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
