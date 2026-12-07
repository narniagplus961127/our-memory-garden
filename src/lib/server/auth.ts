import "server-only";
import { cache } from "react";
import { createNeonAuth } from "@neondatabase/auth/next/server";
import {
  createAuthServer,
  extractNeonAuthCookies,
} from "@neondatabase/auth/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { database } from "./db";
import { localAuth } from "./local-auth";
import { authMode, isConfigured, siteUrl } from "../config";
import type { Administrator } from "./pages";
import { bodyJson, RequestError } from "./http";
import { limitRequest } from "./request-rate-limit";
let neon: ReturnType<typeof createNeonAuth> | undefined;
let sessionReader: ReturnType<typeof createAuthServer> | undefined;

function readServerSession() {
  sessionReader ??= createAuthServer({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookieSecret: process.env.NEON_AUTH_COOKIE_SECRET!,
    context: async () => {
      const incoming = await headers();
      return {
        getCookies: () => extractNeonAuthCookies(incoming),
        // Server Components cannot mutate response cookies. This adapter is
        // restricted to verified session reads; writable API routes keep the
        // Next adapter below so sign-in/refresh/sign-out cookies still persist.
        setCookie: () => {},
        getHeader: (name: string) => incoming.get(name),
        getOrigin: siteUrl,
        getFramework: () => "nextjs",
      };
    },
  });
  return sessionReader.getSession({ query: { disableCookieCache: "true" } });
}
export function neonAuth() {
  return (neon ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: {
      secret: process.env.NEON_AUTH_COOKIE_SECRET!,
    },
  }));
}
async function lookupAdministrator(
  requestHeaders?: Headers,
): Promise<Administrator | null> {
  if (!isConfigured()) return null;
  const user =
    authMode() === "local"
      ? (
          await localAuth().api.getSession({
            headers: requestHeaders ?? (await headers()),
          })
        )?.user
      : (
          await (requestHeaders
            ? neonAuth().getSession({ query: { disableCookieCache: "true" } })
            : readServerSession())
        ).data?.user;
  if (!user) return null;
  const rows =
    await database()`select user_id from garden_administrators where user_id=${user.id} limit 1`;
  return rows.length
    ? { id: user.id, email: user.email, name: user.name }
    : null;
}
// React memoization lasts only for this render request. API routes continue to
// verify their own session/allowlist and never reuse another visitor's decision.
const renderAdministrator = cache(() => lookupAdministrator());
export function currentAdministrator(requestHeaders?: Headers) {
  return requestHeaders
    ? lookupAdministrator(requestHeaders)
    : renderAdministrator();
}
export async function requireAdministrator(): Promise<Administrator> {
  const admin = await currentAdministrator();
  if (!admin) redirect("/login");
  return admin;
}
export async function handleAuth(request: Request): Promise<Response> {
  if (!isConfigured())
    return Response.json(
      { message: "The garden is not connected yet." },
      { status: 503 },
    );
  const path = new URL(request.url).pathname.replace(/^\/api\/auth\//, "");
  if (
    ![
      "get-session",
      "sign-in/email",
      "sign-out",
      "request-password-reset",
      "reset-password",
    ].includes(path) &&
    !(request.method === "GET" && path.startsWith("reset-password/"))
  )
    return Response.json({ message: "Not found" }, { status: 404 });
  if (
    request.method === "POST" &&
    request.headers.get("origin") !== new URL(siteUrl()).origin
  )
    return Response.json(
      { message: "Request not permitted." },
      { status: 403, headers: { "Cache-Control": "private, no-store" } },
    );
  const limited = limitRequest(
    request,
    "auth:" +
      (path.startsWith("reset-password/") ? "reset-password-link" : path),
    path === "request-password-reset" ? 10 : path === "get-session" ? 300 : 30,
  );
  if (limited) return limited;
  if (request.method === "POST") {
    let body: Record<string, unknown>;
    try {
      body = await bodyJson(request, 8192);
    } catch (error) {
      return Response.json(
        {
          message:
            error instanceof RequestError ? error.message : "Invalid request.",
        },
        {
          status: error instanceof RequestError ? error.status : 400,
          headers: { "Cache-Control": "private, no-store" },
        },
      );
    }
    if (path === "sign-in/email" || path === "request-password-reset") {
      const email =
        typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const exists =
        email.length > 0 &&
        email.length < 255 &&
        (
          await database()`select user_id from garden_administrators where lower(email)=${email} limit 1`
        ).length > 0;
      if (!exists)
        return path === "request-password-reset"
          ? Response.json({ status: true })
          : Response.json(
              { message: "Email or password is incorrect." },
              { status: 401 },
            );
      if (path === "request-password-reset") {
        body.redirectTo = siteUrl() + "/reset-password";
      }
    }
    const requestHeaders = new Headers(request.headers);
    requestHeaders.delete("Content-Length");
    requestHeaders.set("Content-Type", "application/json");
    request = new Request(request.url, {
      method: "POST",
      headers: requestHeaders,
      body: JSON.stringify(body),
    });
  }
  const response =
    authMode() === "local"
      ? await localAuth().handler(request)
      : await neonAuth()
          .handler()
          [request.method === "GET" ? "GET" : "POST"](request, {
            params: Promise.resolve({ path: path.split("/") }),
          });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
