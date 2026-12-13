import { currentAdministrator } from "@/lib/server/auth";
import { gridPages } from "@/lib/server/organization";
import { errorResponse, RequestError } from "@/lib/server/http";
import { validGrid } from "@/lib/organization";
import { limitPublicRead } from "@/lib/server/public-read-limit";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const limited = limitPublicRead(request);
  if (limited) return limited;
  try {
    let selection: unknown;
    try {
      const raw = new URL(request.url).searchParams.get("selection") ?? "null";
      if (raw.length > 12000) throw new Error();
      selection = JSON.parse(raw);
    } catch {
      throw new RequestError(400, "Choose pages or a category for this grid.");
    }
    if (!validGrid(selection))
      throw new RequestError(400, "Choose pages or a category for this grid.");
    return Response.json(
      await gridPages(
        { ...selection, limit: Math.min(selection.limit ?? 1000, 1000) },
        await currentAdministrator(request.headers),
      ),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
