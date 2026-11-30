import { currentAdministrator } from "@/lib/server/auth";
import {
  assertSameOrigin,
  bodyJson,
  errorResponse,
  RequestError,
} from "@/lib/server/http";
import {
  completeMusic,
  initiateMusic,
  musicSettings,
  saveMusic,
} from "@/lib/server/music";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    if (!(await currentAdministrator(request.headers)))
      throw new RequestError(401, "Sign in to manage music.");
    return Response.json(await musicSettings(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await currentAdministrator(request.headers);
    if (!admin) throw new RequestError(401, "Sign in to manage music.");
    const body = await bodyJson(request, 4096);
    const result =
      body.action === "upload"
        ? await initiateMusic(admin.id, body)
        : body.action === "complete"
          ? await completeMusic(admin.id, body)
          : body.action === "save"
            ? await saveMusic(body)
            : null;
    if (!result) throw new RequestError(400, "Choose a music action.");
    return Response.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
