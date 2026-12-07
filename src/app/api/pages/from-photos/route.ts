import { currentAdministrator } from "@/lib/server/auth";
import {
  assertSameOrigin,
  bodyJson,
  errorResponse,
  RequestError,
} from "@/lib/server/http";
import { createPhotoPage, photoPageChoices } from "@/lib/server/photo-pages";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  try {
    if (!(await currentAdministrator(request.headers)))
      throw new RequestError(401, "Sign in to manage the garden.");
    return Response.json(await photoPageChoices(), { headers });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await currentAdministrator(request.headers);
    if (!admin) throw new RequestError(401, "Sign in to manage the garden.");
    return Response.json(
      await createPhotoPage(admin, await bodyJson(request, 300_000)),
      { status: 201, headers },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
