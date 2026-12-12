const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const publicCachePrefix = "/public-cache/";

export function cacheablePublicPath(path: string) {
  if (path === "/" || path === "/garden") return true;
  const parts = path.split("/");
  return (
    parts.length === 3 &&
    (parts[1] === "garden" || parts[1] === "category") &&
    parts[2].length <= 100 &&
    slug.test(parts[2])
  );
}

export function publicCachePath(revision: string, path: string) {
  return publicCachePrefix + revision + (path === "/" ? "" : path);
}

export function canCachePublicRequest(request: Request) {
  const url = new URL(request.url);
  return (
    ["GET", "HEAD"].includes(request.method) &&
    cacheablePublicPath(url.pathname) &&
    !request.headers.get("cookie") &&
    !request.headers.has("authorization") &&
    !request.headers.has("next-action") &&
    [...url.searchParams.keys()].every((key) => key === "_rsc")
  );
}
