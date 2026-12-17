import {
  customEmbedCodeLimit,
  customEmbedDocument,
  embedPolicy,
} from "@/lib/custom-embed";
import { currentAdministrator } from "@/lib/server/auth";
import {
  assertSameOrigin,
  errorResponse,
  RequestError,
} from "@/lib/server/http";
import { readBoundedText, RequestSizeError } from "@/lib/server/request-body";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    if (!(await currentAdministrator(request.headers)))
      throw new RequestError(401, "Sign in to preview an embed.");
    // Each UTF-16 code unit can require up to nine form-encoded bytes.
    const payload = await readBoundedText(
      request,
      customEmbedCodeLimit * 9 + 5,
    );
    // Form submissions normalize newlines to CRLF. Restore the editor's text.
    const code = new URLSearchParams(payload)
      .get("code")
      ?.replace(/\r\n/g, "\n");
    if (!code || code.length > customEmbedCodeLimit)
      throw new RequestError(400, "Invalid embed code.");
    return new Response(customEmbedDocument(code), {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": `${embedPolicy}; frame-ancestors 'self'; sandbox allow-scripts`,
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (error) {
    return errorResponse(
      error instanceof RequestSizeError
        ? new RequestError(413, error.message)
        : error,
    );
  }
}
