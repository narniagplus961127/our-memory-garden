import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { database } from "./db";

export const mediaGateHeader = "x-garden-media-gate";
export const mediaCdnPolicy = "public, max-age=86400";

export function mediaCdnEnabled() {
  return (
    process.env.GARDEN_MEDIA_CDN_CACHE !== "0" &&
    Boolean(process.env.NEON_AUTH_COOKIE_SECRET) &&
    (process.env.VERCEL === "1" || process.env.GARDEN_MEDIA_CDN_CACHE === "1")
  );
}

// Internal, domain-separated proof that this request passed Proxy. Never a
// photo access token: Proxy still checks live visibility before every cache hit.
export function mediaGateProof(id: string, kind: string) {
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  return secret
    ? createHmac("sha256", secret)
        .update(`garden-media-cdn-v1:${id}:${kind}`)
        .digest("hex")
    : "";
}

export function validMediaGate(proof: string | null, id: string, kind: string) {
  if (!mediaCdnEnabled() || !proof || !/^[a-f0-9]{64}$/.test(proof))
    return false;
  return timingSafeEqual(
    Buffer.from(proof),
    Buffer.from(mediaGateProof(id, kind)),
  );
}

// Start with the indexed collection entries. Only direct image, gallery and
// cover references need the walk through current public page documents.
export function publicPhotoReference(
  sql: ReturnType<typeof database>,
  id: string,
) {
  return sql`case when exists (
    select 1 from photo_grid_entries e
    join photo_grids g on g.id=e.grid_id
    join pages p on p.id=g.page_id
    join lateral garden_grid_refs(p.content) ref on ref.grid_id=g.id
      and e.first_revision<=ref.revision and (e.end_revision is null or e.end_revision>ref.revision)
    where e.photo_id=${id} and p.visibility='public' and p.deleted_at is null
  ) then true else exists (
    select 1 from pages p where p.visibility='public' and p.deleted_at is null
      and (p.cover_photo_id=${id} or p.sharing_cover_photo_id=${id} or exists (
        select 1 from garden_photo_ids(p.content) refs(photo_id) where refs.photo_id=${id}
      ))
  ) end`;
}

export async function isPublicPhoto(id: string) {
  const sql = database();
  const [row] = await sql<{ allowed: boolean }[]>`
    select ${publicPhotoReference(sql, id)} as allowed
    from media_photos p where p.id=${id} and p.status='ready'`;
  return row?.allowed ?? false;
}
