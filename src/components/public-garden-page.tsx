import { GardenContent } from "@/components/garden-content";
import { currentAdministrator } from "@/lib/server/auth";
import { getPageBySlug } from "@/lib/server/addresses";
import { notFound } from "next/navigation";
import { PublicLoadingBoundary } from "@/components/public-loading-boundary";
import { PublicPageMain } from "@/components/public-page-main";
import { pageLoadingShape } from "@/lib/page-loading";
import { gardenIndexHref } from "@/lib/destinations";
import { ArrowLeft } from "lucide-react";
export async function PublicGardenPage({
  params,
  anonymous = false,
}: {
  params: Promise<{ slug: string }>;
  anonymous?: boolean;
}) {
  const page = await getPageBySlug(
    (await params).slug,
    anonymous ? null : await currentAdministrator(),
  );
  if (!page) notFound();
  return (
    <PublicLoadingBoundary shape={pageLoadingShape(page.content)}>
      <PublicPageMain
        pageId={page.id}
        className="public-page public-visual-page"
      >
        <div
          className="page-content public-page-heading"
          style={{
            display:
              page.content.root.props.showTitle === false ? "none" : undefined,
          }}
        >
          <h1>{page.title}</h1>
        </div>
        <GardenContent
          data={page.content}
          pageId={page.id}
          pageDate={page.page_date}
          anonymous={anonymous}
        />
        <div className="memory-return page-content">
          <a className="memory-route-link" href={gardenIndexHref}>
            <ArrowLeft aria-hidden="true" size={16} />
            Back to memories
          </a>
        </div>
      </PublicPageMain>
    </PublicLoadingBoundary>
  );
}
