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

export async function isPublicPhoto(id: string) {
  const [row] = await database()<{ allowed: boolean }[]>`
    select exists(select 1 from media_photos p
      where p.id=${id} and p.status='ready' and exists(
        select 1 from garden_media_usages u where u.photo_id=p.id
          and u.visibility='public' and not u.deleted and not u.history
      )) as allowed`;
  return row.allowed;
}
