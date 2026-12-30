"use client";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  pageListHref,
  formatAdminDate,
  type PageListQuery,
  type PageVisibilityFilter,
} from "@/lib/page-list";
import { ListPagination } from "./list-pagination";
import { Input } from "./ui/input";
import { Search } from "lucide-react";
import { Label } from "./ui/label";
import { NativeSelect, NativeSelectOption } from "./ui/native-select";
import type { AdminListOrder } from "@/lib/admin-list-order";
import type { PageCardData } from "@/lib/pages";
import {
  AdminListActions,
  AdminListOrderStatus,
  AdminListRow,
  ListDragFeedback,
} from "./admin-list-row";
import { useAdminListOrder } from "./use-admin-list-order";
import { TrashAction } from "./page-recovery";
import { Toast } from "./toast";
import { publicPageHref } from "@/lib/page-address";
const pageLabel = (page: PageCardData) => page.title;
const pageSortOptions = [
  { value: "manual", label: "Manual order", field: null, direction: 1 },
  { value: "title-asc", label: "Name A–Z", field: "title", direction: 1 },
  { value: "title-desc", label: "Name Z–A", field: "title", direction: -1 },
  {
    value: "created-desc",
    label: "Created date · newest first",
    field: "created_at",
    direction: -1,
  },
  {
    value: "created-asc",
    label: "Created date · oldest first",
    field: "created_at",
    direction: 1,
  },
  {
    value: "page-date-desc",
    label: "Page date · newest first",
    field: "page_date",
    direction: -1,
  },
  {
    value: "page-date-asc",
    label: "Page date · oldest first",
    field: "page_date",
    direction: 1,
  },
  {
    value: "updated-desc",
    label: "Recently updated",
    field: "updated_at",
    direction: -1,
  },
  {
    value: "updated-asc",
    label: "Least recently updated",
    field: "updated_at",
    direction: 1,
  },
] as const;
const names = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

function PageCardDate({
  page,
  field,
  showTime,
}: {
  page: PageCardData;
  field: "created_at" | "updated_at" | "page_date";
  showTime: boolean;
}) {
  const date = page[field];
  if (!date) return <span>No page date</span>;
  const label =
    field === "created_at"
      ? "Created"
      : field === "page_date"
        ? "Page date"
        : "Updated";
  return (
    <span>
      {label}{" "}
      <time dateTime={date}>
        {formatAdminDate(
          date,
          field === "page_date"
            ? "calendar"
            : showTime
              ? "compact-timestamp"
              : "date",
        )}
      </time>
    </span>
  );
}
export function AdminPageCards({
  pages,
  order,
  allowTrash = false,
  paged,
}: {
  pages: PageCardData[];
  order?: AdminListOrder;
  allowTrash?: boolean;
  paged?: { query: PageListQuery; more: boolean };
}) {
  const [notice, setNotice] = useState("");
  const [removal, setRemoval] = useState<PageCardData | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [query, setQuery] = useState(paged?.query.search ?? "");
  const [sortKey, setSortKey] = useState<string>(
    paged?.query.sort ?? (order ? "page-date-desc" : "manual"),
  );
  const [visibility, setVisibility] = useState<PageVisibilityFilter>(
    paged?.query.visibility ?? "all",
  );
  const router = useRouter();
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pending, startTransition] = useTransition();
  const previousQuery = useRef(paged?.query);
  useEffect(() => {
    if (paged) {
      const previous = previousQuery.current;
      // Preserve characters typed while a server search is still returning.
      setQuery((current) =>
        current.trim() === previous?.search ? paged.query.search : current,
      );
      setSortKey((current) =>
        current === previous?.sort ? paged.query.sort : current,
      );
      setVisibility((current) =>
        current === previous?.visibility ? paged.query.visibility : current,
      );
      previousQuery.current = paged.query;
    }
  }, [paged?.query.search, paged?.query.sort, paged?.query.visibility]);
  useEffect(() => {
    if (
      !paged ||
      (query.trim() === paged.query.search &&
        sortKey === paged.query.sort &&
        visibility === paged.query.visibility)
    )
      return;
    const timer = setTimeout(
      () =>
        startTransition(() =>
          router.replace(
            pageListHref("/admin/pages", 1, {
              page: 1,
              search: query.trim(),
              sort: sortKey as PageListQuery["sort"],
              visibility,
            }),
            { scroll: false },
          ),
        ),
      250,
    );
    searchTimer.current = timer;
    return () => {
      clearTimeout(timer);
      if (searchTimer.current === timer) searchTimer.current = null;
    };
  }, [
    query,
    sortKey,
    visibility,
    paged?.query.search,
    paged?.query.sort,
    paged?.query.visibility,
    router,
  ]);
  const controlsId = useId();
  const search = query.trim().toLowerCase();
  const option =
    pageSortOptions.find(({ value }) => value === sortKey) ??
    pageSortOptions[0];
  const { field, direction } = option;
  const canReorder =
    Boolean(order) &&
    !search &&
    visibility === "all" &&
    field === null &&
    !pending &&
    (!paged ||
      (paged.query.sort === sortKey &&
        !paged.query.search &&
        paged.query.visibility === "all"));
  const sort = useAdminListOrder(
    "pages",
    pages,
    pageLabel,
    order,
    !canReorder || Boolean(removal),
    Boolean(paged),
  );
  const matches = search
    ? sort.ordered.filter(
        ({ title, slug }) =>
          title.toLowerCase().includes(search) ||
          ("/garden/" + slug).includes(search),
      )
    : sort.ordered;
  const visible = paged
    ? canReorder
      ? sort.ordered
      : pages
    : field
      ? matches.toSorted((a, b) => {
          const left = a[field];
          const right = b[field];
          // Undated pages follow dated pages in both directions.
          if (!left || !right) return Number(!left) - Number(!right);
          return (
            direction *
            (field === "title"
              ? names.compare(left, right)
              : left.localeCompare(right))
          );
        })
      : matches;
  const dateField =
    field === "created_at" || field === "page_date" ? field : "updated_at";
  const listPending = Boolean(
    paged &&
    (pending ||
      query.trim() !== paged.query.search ||
      sortKey !== paged.query.sort ||
      visibility !== paged.query.visibility),
  );
  const editHref = (id: string) =>
    pageListHref("/admin/pages/" + id, paged?.query.page ?? 1, paged?.query);

  return (
    <>
      {notice && <Toast message={notice} onDismiss={() => setNotice("")} />}
      {order && (
        <div className="admin-page-list-controls mb-4 grid gap-3">
          <div className="admin-page-list-search relative min-w-0">
            <Label className="sr-only" htmlFor={controlsId + "-search"}>
              Search pages
            </Label>
            <Search
              className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              className="ps-9"
              id={controlsId + "-search"}
              type="search"
              maxLength={200}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          {paged && (
            <div className="grid min-w-0">
              <Label className="sr-only" htmlFor={controlsId + "-visibility"}>
                Page visibility
              </Label>
              <NativeSelect
                id={controlsId + "-visibility"}
                value={visibility}
                onChange={(event) =>
                  setVisibility(event.target.value as PageVisibilityFilter)
                }
              >
                <NativeSelectOption value="all">All pages</NativeSelectOption>
                <NativeSelectOption value="public">Public</NativeSelectOption>
                <NativeSelectOption value="private">Private</NativeSelectOption>
              </NativeSelect>
            </div>
          )}
          <div className="grid min-w-0 gap-2">
            <Label className="sr-only" htmlFor={controlsId + "-sort"}>
              Sort by
            </Label>
            <NativeSelect
              id={controlsId + "-sort"}
              value={sortKey}
              onChange={(event) => setSortKey(event.target.value)}
            >
              {pageSortOptions.map(({ value, label }) => (
                <NativeSelectOption key={value} value={value}>
                  {label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        </div>
      )}
      {pending && (
        <p role="status" className="my-3 text-sm text-muted-foreground">
          Updating pages…
        </p>
      )}
      {visible.length ? (
        <ul className="admin-list admin-page-cards">
          {visible.map((page) => (
            <li key={page.id} {...(canReorder && sort.rowProps(page.id))}>
              <AdminListRow
                title={page.title}
                locked={sort.busy || listPending}
                onNavigate={() => {
                  if (searchTimer.current) clearTimeout(searchTimer.current);
                }}
                href={editHref(page.id)}
                showEdit={false}
                reorder={
                  canReorder
                    ? sort.cardProps({ id: page.id, label: page.title })
                    : undefined
                }
                detail={
                  <span className="admin-page-meta">
                    {page.is_homepage && <span>Homepage</span>}
                    <span
                      className="admin-page-visibility"
                      data-visibility={page.visibility}
                    >
                      {page.visibility === "private" ? "Private" : "Public"}
                    </span>
                    <PageCardDate
                      page={page}
                      field={dateField}
                      showTime={!paged && !order}
                    />
                  </span>
                }
                trailing={
                  allowTrash && (
                    <AdminListActions
                      list="pages"
                      id={page.id}
                      title={page.title}
                      href={editHref(page.id)}
                      viewHref={publicPageHref(page)}
                      disabled={sort.busy || listPending}
                      onNavigate={() => {
                        // A queued list search must not replace a chosen destination.
                        if (searchTimer.current)
                          clearTimeout(searchTimer.current);
                      }}
                      removalDisabled={page.is_homepage}
                      onRemove={(trigger) => {
                        returnFocus.current = trigger.current;
                        setRemoval(page);
                      }}
                    />
                  )
                }
              />
            </li>
          ))}
        </ul>
      ) : paged && paged.query.page > 1 ? (
        <div className="empty-state" role="status">
          No more pages. Use Previous to return to the earlier pages.
        </div>
      ) : search || visibility !== "all" ? (
        <div className="empty-state" role="status">
          {visibility === "all"
            ? "No pages match your search."
            : "No pages match these filters."}
        </div>
      ) : (
        <div className="empty-state">
          <h2>Your first page starts here</h2>
          <p className="muted">
            Create a private page and give a memory a place to grow.
          </p>
        </div>
      )}
      {order && (
        <>
          {canReorder && <ListDragFeedback {...sort} />}
          <AdminListOrderStatus {...sort} />
        </>
      )}
      {paged && (
        <ListPagination
          path="/admin/pages"
          page={paged.query.page}
          more={paged.more}
          query={paged.query}
        />
      )}
      {removal && (
        <TrashAction
          page={removal}
          list={{
            onClose: () => setRemoval(null),
            returnFocus,
          }}
          onDone={(message) => {
            returnFocus.current = document.getElementById("pages-title");
            setNotice(message);
          }}
        />
      )}
    </>
  );
}
