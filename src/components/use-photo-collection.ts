"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { photoGridBatchSize, type GridPhotoBatch } from "@/lib/photo-grid";
import { fetchGridBatch } from "@/lib/photo-grid-client";

// Fetch only the metadata batches needed by the current slide, including loops
// from the first photo to the last. Keep at most six batches in this instance.
export function usePhotoCollection(initial?: GridPhotoBatch, url?: string) {
  const cache = useRef(
    new Map<number, GridPhotoBatch>(initial ? [[0, initial]] : []),
  );
  const [batches, setBatches] = useState(cache.current);
  const [total, setTotal] = useState(initial?.total ?? 0);
  const latestTotal = useRef(total);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(
    new Map<number, { request: AbortController; promise: Promise<void> }>(),
  );
  const mounted = useRef(false);
  const wanted = useRef<[number, number]>([0, 0]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      for (const { request } of pending.current.values()) request.abort();
    };
  }, []);
  const ensureRange = useCallback(
    async (first: number, last: number) => {
      wanted.current = [first, last];
      setError("");
      const firstOffset =
        Math.floor(first / photoGridBatchSize) * photoGridBatchSize;
      if (!url) return cache.current.get(firstOffset);
      const requests: Promise<void>[] = [];
      for (
        let offset = firstOffset;
        offset <= last;
        offset += photoGridBatchSize
      ) {
        const hit = cache.current.get(offset);
        if (hit) {
          cache.current.delete(offset);
          cache.current.set(offset, hit);
          continue;
        }
        const previous = pending.current.get(offset);
        if (previous && !previous.request.signal.aborted) {
          requests.push(previous.promise);
          continue;
        }
        const request = new AbortController();
        setLoading(true);
        const promise = fetchGridBatch(
          url,
          offset,
          request.signal,
          offset > 0 ? latestTotal.current : undefined,
        )
          .then((next) => {
            if (!mounted.current || request.signal.aborted) return;
            cache.current.set(offset, next);
            while (cache.current.size > 6)
              cache.current.delete(cache.current.keys().next().value!);
            setBatches(new Map(cache.current));
            latestTotal.current = next.total;
            setTotal(next.total);
          })
          .catch((failure: Error) => {
            const [start, end] = wanted.current;
            if (
              mounted.current &&
              !request.signal.aborted &&
              offset <= end &&
              offset + photoGridBatchSize > start
            )
              setError(failure.message);
          })
          .finally(() => {
            if (pending.current.get(offset)?.request === request)
              pending.current.delete(offset);
            if (mounted.current && !request.signal.aborted)
              setLoading(pending.current.size > 0);
          });
        pending.current.set(offset, { request, promise });
        requests.push(promise);
      }
      await Promise.all(requests);
      return cache.current.get(firstOffset);
    },
    [url],
  );
  return {
    total,
    loading,
    error,
    ensureRange,
    photo: (index: number) =>
      batches.get(Math.floor(index / photoGridBatchSize) * photoGridBatchSize)
        ?.photos[index % photoGridBatchSize],
    retry: () => ensureRange(...wanted.current),
  };
}
