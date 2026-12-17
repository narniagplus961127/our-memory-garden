import { NextResponse, type NextRequest } from "next/server";
import {
  isPublicPhoto,
  mediaCdnEnabled,
  mediaGateHeader,
  mediaGateProof,
} from "@/lib/server/media-cdn";
import { limitRequest } from "@/lib/server/request-rate-limit";
import {
  canCachePublicRequest,
  cacheablePublicPath,
  publicCachePath,
  publicCachePrefix,
} from "@/lib/public-cache-path";
import {
  publicCacheEnabled,
  publicRevision,
  publicCacheHeader,
  publicCacheProof,
  validPublicCacheProof,
} from "@/lib/server/public-cache";
const cacheRetryHeader = "x-garden-public-cache-retry";

function protectAdminDocument(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const development = process.env.NODE_ENV === "development";
  const region = process.env.AWS_REGION || "ap-southeast-1";
  const storageOrigin = process.env.AWS_ENDPOINT_URL_S3
    ? new URL(process.env.AWS_ENDPOINT_URL_S3).origin
    : `https://s3.${region}.amazonaws.com${region.startsWith("cn-") ? ".cn" : ""}`;
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' ${storageOrigin}`,
    `media-src 'self' blob: ${storageOrigin}`,
    "frame-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
  const headers = new Headers(request.headers);
  // Next.js reads the request policy to add the nonce to its rendered scripts.
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

// This must remain in front of the CDN even when new cache writes are disabled.
// Revoked public copies may still be cached, but must never bypass this check.
export async function proxy(request: NextRequest) {
  let decodedPath = request.nextUrl.pathname;
  try {
    decodedPath = decodeURIComponent(decodedPath);
  } catch {
    /* Invalid URLs cannot reach the internal cache route. */
  }
  if (
    (decodedPath === "/admin" || decodedPath.startsWith("/admin/")) &&
    request.headers.get("rsc") !== "1"
  ) {
    return protectAdminDocument(request);
  }
  if (
    decodedPath === "/public-cache" ||
    decodedPath.startsWith(publicCachePrefix)
  ) {
    const [, , revision, ...segments] = decodedPath.split("/");
    const path = "/" + segments.join("/");
    if (
      publicCacheEnabled() &&
      cacheablePublicPath(path) &&
      !request.headers.get("cookie") &&
      !request.headers.has("authorization") &&
      validPublicCacheProof(
        request.headers.get(publicCacheHeader),
        revision,
        path,
      )
    ) {
      try {
        const latest = await publicRevision(path);
        if (revision === latest) {
          const clean = new Headers(request.headers);
          clean.delete(publicCacheHeader);
          clean.delete(cacheRetryHeader);
          return NextResponse.next({ request: { headers: clean } });
        }
        // An edit may commit between the outer rewrite and this live gate.
        // Follow the new revision instead of caching/showing a false 404.
        const retries = Number(request.headers.get(cacheRetryHeader) ?? "0");
        if (Number.isInteger(retries) && retries >= 0 && retries < 2) {
          const destination = request.nextUrl.clone();
          destination.pathname = publicCachePath(latest, path);
          const incoming = new Headers(request.headers);
          incoming.set(publicCacheHeader, publicCacheProof(latest, path));
          incoming.set(cacheRetryHeader, String(retries + 1));
          return NextResponse.rewrite(destination, {
            request: { headers: incoming },
          });
        }
        return NextResponse.json(
          { error: "The garden changed while loading. Please try again." },
          {
            status: 503,
            headers: {
              "Cache-Control": "private, no-store",
              "Vercel-CDN-Cache-Control": "no-store",
            },
          },
        );
      } catch {
        /* Fail closed rather than serve an old render. */
      }
    }
    return NextResponse.json(
      { error: "Page not found." },
      {
        status: 404,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  }
  if (!decodedPath.startsWith("/api/media/")) {
    if (cacheablePublicPath(request.nextUrl.pathname)) {
      const limited = limitRequest(request, "public-page", 180);
      if (limited) return limited;
    }
    if (!publicCacheEnabled() || !canCachePublicRequest(request))
      return NextResponse.next();
    try {
      const destination = request.nextUrl.clone();
      const revision = await publicRevision(destination.pathname);
      const incoming = new Headers(request.headers);
      incoming.delete(cacheRetryHeader);
      incoming.set(
        publicCacheHeader,
        publicCacheProof(revision, destination.pathname),
      );
      destination.pathname = publicCachePath(revision, destination.pathname);
      return NextResponse.rewrite(destination, {
        request: { headers: incoming },
      });
    } catch {
      // No old public response may escape if its live revision cannot be read.
      return NextResponse.json(
        { error: "The garden is temporarily unavailable. Try again." },
        {
          status: 503,
          headers: {
            "Cache-Control": "private, no-store",
            "Vercel-CDN-Cache-Control": "no-store",
          },
        },
      );
    }
  }
  const incoming = new Headers(request.headers);
  incoming.delete(mediaGateHeader);
  let id: string, kind: string;
  try {
    // Match Route Handler parameter decoding too; an encoded path must not
    // skip the live gate if the CDN normalizes equivalent URL spellings.
    const segments = request.nextUrl.pathname.split("/");
    id = decodeURIComponent(segments[3] ?? "");
    kind = decodeURIComponent(segments[4] ?? "");
  } catch {
    return NextResponse.json(
      { error: "Photo not found." },
      { status: 404, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  const optimized =
    kind === "display" ||
    /^thumb-(320|640|1280)$/.test(kind ?? "") ||
    /^card-(320|480|640)$/.test(kind ?? "");
  if (!optimized || !["GET", "HEAD"].includes(request.method))
    return NextResponse.next({ request: { headers: incoming } });
  const limited = limitRequest(request, "media-gate", 1200);
  if (limited) return limited;
  if (!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(id))
    return NextResponse.json(
      { error: "Photo not found." },
      { status: 404, headers: { "Cache-Control": "private, no-store" } },
    );
  try {
    if (await isPublicPhoto(id)) {
      if (mediaCdnEnabled())
        incoming.set(mediaGateHeader, mediaGateProof(id, kind));
      return NextResponse.next({ request: { headers: incoming } });
    }
    // A redirect responds before the cached public body can be used. The
    // separate uncached endpoint revalidates the administrator normally.
    const destination = request.nextUrl.clone();
    destination.pathname = `/api/media-access/${id}/${kind}`;
    const response = NextResponse.redirect(destination, 307);
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Vercel-CDN-Cache-Control", "no-store");
    return response;
  } catch {
    // Storage/database outages must never fall through to an old public copy.
    return NextResponse.json(
      { error: "Photos are temporarily unavailable. Try again." },
      {
        status: 503,
        headers: {
          "Cache-Control": "private, no-store",
          "Vercel-CDN-Cache-Control": "no-store",
        },
      },
    );
  }
}

export const config = {
  matcher: [
    "/api/media/:id/:kind",
    // Include encoded spellings of the internal route, too. Public assets and
    // APIs outside the existing photo gate do not need this extra invocation.
    "/((?!api/|_next/|brand/|fonts/|icon|apple-icon|robots.txt|sitemap.xml).*)",
  ],
};
