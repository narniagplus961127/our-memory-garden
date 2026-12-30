import type { Metadata } from "next";
import { PageCards } from "@/components/page-cards";
import { isConfigured, siteUrl } from "@/lib/config";
import { publicGardenFacets, publicPageBatch } from "@/lib/server/page-list";
import { type PageSearchParams } from "@/lib/page-list";
import { ListPagination } from "@/components/list-pagination";
import { readGardenQuery, gardenFilterParams } from "@/lib/garden-browse";
import { GardenFilters } from "@/components/garden-filters";
import { PublicLoadingBoundary } from "@/components/public-loading-boundary";
import { PublicPageMain } from "@/components/public-page-main";
import { gardenIndexHref, gardenIndexTitle } from "@/lib/destinations";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: gardenIndexTitle,
  alternates: { canonical: siteUrl() + gardenIndexHref },
  robots: { index: false, follow: true },
};

export default function GardenIndex(props: {
  searchParams: Promise<PageSearchParams>;
}) {
  return (
    <PublicLoadingBoundary variant="collection">
      <GardenIndexContent {...props} />
    </PublicLoadingBoundary>
  );
}
async function GardenIndexContent({
  searchParams,
}: {
  searchParams: Promise<PageSearchParams>;
}) {
  const query = readGardenQuery(await searchParams);
  const { page } = query;
  const [{ cards, more }, facets] = isConfigured()
    ? await Promise.all([
        publicPageBatch(page, query.categoryId || undefined, {
          ...query,
          excludeHomepage: true,
        }),
        publicGardenFacets(),
      ])
    : [
        { cards: [], more: false },
        { years: [], categories: [] },
      ];

  return (
    <PublicPageMain className="public-page">
      <div className="page-content public-page-heading">
        <h1>{gardenIndexTitle}</h1>
        <GardenFilters
          query={query}
          {...facets}
          count={cards.length}
          more={more}
        />
        {cards.length === 0 && (
          <p className="muted">
            {query.search || query.year || query.categoryId
              ? "No memories match these filters. Try another year, category or search."
              : page > 1
                ? "No more pages."
                : "No public pages yet."}
          </p>
        )}
      </div>
      {cards.length > 0 && (
        <PageCards cards={cards} prioritizeFirstCover deferCovers />
      )}
      <ListPagination
        path={gardenIndexHref}
        page={page}
        more={more}
        extra={gardenFilterParams(query)}
      />
    </PublicPageMain>
  );
}
