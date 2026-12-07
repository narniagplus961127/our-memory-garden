import { serveMedia } from "@/lib/server/media-response";
export const dynamic = "force-dynamic";
function serve(
  request: Request,
  context: { params: Promise<{ id: string; kind: string }> },
) {
  return serveMedia(request, context, false);
}
export const GET = serve;
export const HEAD = serve;
