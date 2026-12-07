import { GardenContent } from "@/components/garden-content";
import { GardenCat } from "@/components/brand";
import { GardenHeader } from "@/components/garden-header";
import { GardenFooter } from "@/components/garden-footer";
import { getHomepage } from "@/lib/server/homepage";
import { isConfigured } from "@/lib/config";
import { publicMetadata } from "@/lib/server/discovery";
import { PublicLoadingBoundary } from "@/components/public-loading-boundary";
import { PublicPageMain } from "@/components/public-page-main";
export async function generateMetadata() {
  return publicMetadata(isConfigured() ? await getHomepage() : null);
}
export const dynamic = "force-dynamic";
export default function HomePage() {
  return (
    <PublicLoadingBoundary>
      <HomeContent />
    </PublicLoadingBoundary>
  );
}
async function HomeContent() {
  const page = isConfigured() ? await getHomepage() : null;
  return (
    <>
      <GardenHeader pageId={page?.id} />
      <PublicPageMain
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
          />
        ) : (
          <div className="page-content">
            <p className="muted">A little place for the moments we share.</p>
            <GardenCat />
          </div>
        )}
      </PublicPageMain>
      <GardenFooter />
    </>
  );
}
