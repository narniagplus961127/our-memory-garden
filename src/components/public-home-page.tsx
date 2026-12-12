import { GardenContent } from "@/components/garden-content";
import { GardenCat } from "@/components/brand";
import { getHomepage } from "@/lib/server/homepage";
import { isConfigured } from "@/lib/config";
import { PublicLoadingBoundary } from "@/components/public-loading-boundary";
import { PublicPageMain } from "@/components/public-page-main";
import { pageLoadingShape } from "@/lib/page-loading";
export async function PublicHomePage({
  anonymous = false,
}: { anonymous?: boolean } = {}) {
  const page = isConfigured() ? await getHomepage() : null;
  return (
    <PublicLoadingBoundary
      shape={page ? pageLoadingShape(page.content) : undefined}
    >
      <PublicPageMain
        pageId={page?.id}
        className={
          page
            ? "public-page public-homepage public-visual-page"
            : "public-page public-homepage"
        }
      >
        <div
          className="page-content public-page-heading"
          style={{
            display:
              page?.content.root.props.showTitle === false ? "none" : undefined,
          }}
        >
          <h1>{page?.title ?? "Our Memory Garden"}</h1>
        </div>
        {page ? (
          <GardenContent
            data={page.content}
            pageId={page.id}
            pageDate={page.page_date}
            anonymous={anonymous}
          />
        ) : (
          <div className="page-content">
            <p className="muted">A little place for the moments we share.</p>
            <GardenCat />
          </div>
        )}
      </PublicPageMain>
    </PublicLoadingBoundary>
  );
}
