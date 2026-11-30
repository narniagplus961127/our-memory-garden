import { musicAudioUrl } from "@/lib/server/music";
import { errorResponse } from "@/lib/server/http";
import { limitRequest } from "@/lib/server/request-rate-limit";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const limited = limitRequest(request, "music-audio", 120);
  if (limited) return limited;
  try {
    return new Response(null, {
      status: 302,
      headers: {
        Location: await musicAudioUrl(
          new URL(request.url).searchParams.get("track"),
        ),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
