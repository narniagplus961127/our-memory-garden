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
export const publicRevision = cache(async (path = "/") => {
  const [row] = await database()<{ revision: string }[]>`
    select 'v2-' || md5(jsonb_build_array(
      r.catalog_revision,r.navigation_revision,r.categories_revision,
      p.id,p.version,p.slug,p.page_date,p.category_ids,p.cover_photo_id,
      p.sharing_title,p.sharing_description,p.sharing_cover_photo_id,p.allow_indexing
    )::text) as revision
    from garden_public_revision r left join pages p on
      p.visibility='public' and p.deleted_at is null and
      ((${path}='/' and p.id=(select homepage_id from garden_settings where singleton))
        or (${path} like '/garden/%' and p.slug=substring(${path} from 9)))
    where r.singleton`;
  if (!row || !/^v2-[a-f0-9]{32}$/.test(row.revision))
    throw new Error("Public cache revision unavailable.");
  return row.revision;
});

export const publicDataRevision = cache(
  async (scope: "navigation" | "categories" | "catalog") => {
    const [row] = await database()<
      {
        navigation_revision: string;
        categories_revision: string;
        catalog_revision: string;
      }[]
    >`select navigation_revision::text,categories_revision::text,catalog_revision::text
    from garden_public_revision where singleton`;
    const revision = row?.[`${scope}_revision`];
    if (!revision || !/^[1-9][0-9]{0,18}$/.test(revision))
      throw new Error("Public cache revision unavailable.");
    return revision;
  },
);

export function publicRead<Args extends unknown[], Result>(
  name: string,
  read: (...args: Args) => Promise<Result>,
) {
  const cached = unstable_cache(
    async (_revision: string, ...args: Args) => read(...args),
    ["garden-public-v2", name],
    { revalidate: 3600 },
  );
  return async (revision: string, ...args: Args) =>
    publicCacheEnabled() ? cached(revision, ...args) : read(...args);
}
