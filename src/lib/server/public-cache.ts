import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { database } from "./db";
import { createHmac, timingSafeEqual } from "node:crypto";
export const publicCacheHeader = "x-garden-public-cache";
export function publicCacheProof(revision: string, path: string) {
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  return secret
    ? createHmac("sha256", secret)
        .update(`garden-public-cache-v1:${revision}:${path}`)
        .digest("hex")
    : "";
}
export function validPublicCacheProof(
  proof: string | null,
  revision: string,
  path: string,
) {
  const expected = publicCacheProof(revision, path);
  return Boolean(
    proof &&
    expected &&
    /^[a-f0-9]{64}$/.test(proof) &&
    timingSafeEqual(Buffer.from(proof), Buffer.from(expected)),
  );
}

export function publicCacheEnabled() {
  return (
    process.env.GARDEN_PUBLIC_CACHE !== "0" &&
    Boolean(process.env.DATABASE_URL) &&
    Boolean(process.env.NEON_AUTH_COOKIE_SECRET) &&
    (process.env.VERCEL === "1" || process.env.GARDEN_PUBLIC_CACHE === "1")
  );
}

// Never persist this check: it is the live revocation boundary before ISR.
export const publicRevision = cache(async () => {
  const [row] = await database()<{ revision: string }[]>`
    select revision::text from garden_public_revision where singleton`;
  if (!row || !/^[1-9][0-9]{0,18}$/.test(row.revision))
    throw new Error("Public cache revision unavailable.");
  return row.revision;
});

export function publicRead<Args extends unknown[], Result>(
  name: string,
  read: (...args: Args) => Promise<Result>,
) {
  const cached = unstable_cache(
    async (_revision: string, ...args: Args) => read(...args),
    ["garden-public-v1", name],
    { revalidate: 3600 },
  );
  return async (revision: string, ...args: Args) =>
    publicCacheEnabled() ? cached(revision, ...args) : read(...args);
}
