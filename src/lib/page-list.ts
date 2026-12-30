export const pageListSize = 24;
export function formatAdminDate(
  value: string,
  kind: "date" | "calendar" | "timestamp" | "compact-timestamp" = "date",
) {
  const date = new Date(value);
  const options = {
    timeZone: kind === "calendar" ? "UTC" : "Asia/Kuala_Lumpur",
  };
  if (kind === "compact-timestamp")
    return date.toLocaleString("en-GB", {
      ...options,
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  return kind === "timestamp"
    ? date.toLocaleString("en-GB", options)
    : date.toLocaleDateString("en-GB", options);
}
export const pageSortOptions = [
  { value: "manual", label: "Manual order" },
  { value: "title-asc", label: "Name A–Z" },
  { value: "title-desc", label: "Name Z–A" },
  { value: "created-desc", label: "Created date · newest first" },
  { value: "created-asc", label: "Created date · oldest first" },
  { value: "page-date-desc", label: "Page date · newest first" },
  { value: "page-date-asc", label: "Page date · oldest first" },
  { value: "updated-desc", label: "Recently updated" },
  { value: "updated-asc", label: "Least recently updated" },
] as const;
export type PageSort = (typeof pageSortOptions)[number]["value"];
export type PageVisibilityFilter = "all" | "public" | "private";
export type PageListQuery = {
  page: number;
  search: string;
  sort: PageSort;
  visibility: PageVisibilityFilter;
};
export type PageSearchParams = Record<string, string | string[] | undefined>;
export function readPageListQuery(params: PageSearchParams): PageListQuery {
  const page = typeof params.page === "string" ? Number(params.page) : 1;
  return {
    page: Number.isSafeInteger(page) && page > 0 ? Math.min(page, 10000) : 1,
    search: typeof params.q === "string" ? params.q.trim().slice(0, 200) : "",
    visibility:
      params.visibility === "public" || params.visibility === "private"
        ? params.visibility
        : "all",
    sort:
      pageSortOptions.find(({ value }) => value === params.sort)?.value ??
      "page-date-desc",
  };
}
export function pageListHref(
  path: string,
  page: number,
  query?: PageListQuery,
  extra?: Record<string, string>,
) {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (query?.search) params.set("q", query.search);
  if (query && query.sort !== "page-date-desc") params.set("sort", query.sort);
  if (query && query.visibility !== "all")
    params.set("visibility", query.visibility);
  for (const [key, value] of Object.entries(extra ?? {}))
    if (value && key !== "page") params.set(key, value);
  return path + (params.size ? "?" + params : "");
}
