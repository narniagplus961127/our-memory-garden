import { NextResponse, type NextRequest } from "next/server";
import {
  isPublicPhoto,
  mediaCdnEnabled,
  mediaGateHeader,
  mediaGateProof,
} from "@/lib/server/media-cdn";
import { limitRequest } from "@/lib/server/request-rate-limit";

// This must remain in front of the CDN even when new cache writes are disabled.
// Revoked public copies may still be cached, but must never bypass this check.
export async function proxy(request: NextRequest) {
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

export const config = { matcher: ["/api/media/:id/:kind"] };
