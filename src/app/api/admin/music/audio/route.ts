import { currentAdministrator } from "@/lib/server/auth";
import { musicAudioUrl } from "@/lib/server/music";
import { errorResponse, RequestError } from "@/lib/server/http";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    if (!(await currentAdministrator(request.headers)))
      throw new RequestError(401, "Sign in to preview music.");
    return new Response(null, {
      status: 302,
      headers: {
        Location: await musicAudioUrl(
          new URL(request.url).searchParams.get("track"),
          true,
        ),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
