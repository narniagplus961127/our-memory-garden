export const validSlug = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) &&
  value.length <= 100;

export function publicPageHref(page: {
  id: string;
  slug?: string;
  is_homepage?: boolean;
}) {
  if (page.is_homepage) return "/";
  return validSlug(page.slug)
    ? "/garden/" + page.slug
    : "/p/" + encodeURIComponent(page.id);
}

export function addressFromTitle(title: string) {
  return title
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "");
}
