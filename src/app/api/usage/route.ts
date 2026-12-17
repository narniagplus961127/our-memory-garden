import { currentAdministrator } from "@/lib/server/auth";
import {
  assertSameOrigin,
  bodyJson,
  errorResponse,
  RequestError,
} from "@/lib/server/http";
import {
  usageOverview,
  usageWarningCount,
  saveUsageSettings,
} from "@/lib/server/usage";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    if (!(await currentAdministrator(request.headers)))
      throw new RequestError(401, "Sign in to view usage.");
    const data =
      new URL(request.url).searchParams.get("view") === "warnings"
        ? { count: await usageWarningCount() }
        : await usageOverview();
    return Response.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    if (!(await currentAdministrator(request.headers)))
      throw new RequestError(401, "Sign in to change usage warnings.");
    return Response.json(
      await saveUsageSettings(await bodyJson(request, 4096)),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
