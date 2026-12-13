import { musicSettings } from "@/lib/server/music";
import { errorResponse } from "@/lib/server/http";
import { isConfigured } from "@/lib/config";
import { limitPublicRead } from "@/lib/server/public-read-limit";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const limited = limitPublicRead(request);
  if (limited) return limited;
  try {
    const settings = isConfigured() ? await musicSettings() : null;
    return Response.json(
      settings?.enabled
        ? {
            enabled: true,
            title: settings.title,
            volume: settings.volume,
            trackId: settings.trackId,
          }
        : { enabled: false },
      { headers: { "Cache-Control": "public, max-age=60, s-maxage=60" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
