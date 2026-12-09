import {
  photoThumbnailKind,
  photoVariantWidths,
  photoCardWidths,
  type PhotoCardKind,
} from "@/lib/media";
import { currentAdministrator } from "@/lib/server/auth";
import { errorResponse, RequestError } from "@/lib/server/http";
import { photoResponse } from "@/lib/server/media";
import { observeOriginResponse } from "@/lib/server/usage";
import { limitRequest } from "@/lib/server/request-rate-limit";
import { mediaCdnPolicy, mediaGateHeader, validMediaGate } from "./media-cdn";
export async function serveMedia(
  request: Request,
  { params }: { params: Promise<{ id: string; kind: string }> },
  shared = true,
) {
  let metricKind: "thumbnail" | "display" | "original" | "other" = "other";
  const limited = limitRequest(request, "media-read", 1200);
  if (limited) return limited;
  try {
    const { id, kind } = await params;
    const imageKind =
      kind === "display" || kind === "original"
        ? kind
        : photoCardWidths.some((width) => kind === `card-${width}`)
          ? (kind as PhotoCardKind)
          : photoVariantWidths.find(
              (width) => kind === photoThumbnailKind(width),
            );
    if (imageKind === undefined)
      throw new RequestError(404, "Photo not found.");
    metricKind =
      imageKind === "display" || imageKind === "original"
        ? imageKind
        : "thumbnail";
    const response = await photoResponse(
      id,
      imageKind,
      () => currentAdministrator(request.headers),
      request.headers.get("If-None-Match"),
      request.method === "HEAD",
      {
        range: request.headers.get("Range"),
        ifRange: request.headers.get("If-Range"),
      },
    );
    const cacheable =
      shared &&
      request.method === "GET" &&
      response.status === 200 &&
      kind !== "original" &&
      !response.headers.has("Vary") &&
      validMediaGate(request.headers.get(mediaGateHeader), id, kind);
    response.headers.set(
      "Vercel-CDN-Cache-Control",
      cacheable ? mediaCdnPolicy : "no-store",
    );
    return request.method === "HEAD"
      ? response
      : observeOriginResponse(response, metricKind);
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set("Vercel-CDN-Cache-Control", "no-store");
    return request.method === "HEAD"
      ? new Response(null, {
          status: response.status,
          headers: response.headers,
        })
      : observeOriginResponse(response, metricKind);
  }
}
