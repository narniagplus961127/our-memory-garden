export type ByteRange = { start: number; end: number };

// One bounded byte range. Unsupported units/multipart ranges fall back to the
// complete representation; invalid or unsatisfiable byte ranges return 416.
export function readByteRange(
  value: string | null,
  size: number,
): ByteRange | "unsatisfiable" | null {
  if (!value || !/^bytes=/i.test(value.trim()) || value.includes(","))
    return null;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(value.trim());
  if (
    !match ||
    (!match[1] && !match[2]) ||
    !Number.isSafeInteger(size) ||
    size <= 0
  )
    return "unsatisfiable";
  const first = match[1] ? Number(match[1]) : null;
  const last = match[2] ? Number(match[2]) : null;
  if (first === null)
    return last && last > 0
      ? { start: Math.max(0, size - last), end: size - 1 }
      : "unsatisfiable";
  if (first >= size || (last !== null && last < first)) return "unsatisfiable";
  return { start: first, end: Math.min(last ?? size - 1, size - 1) };
}
